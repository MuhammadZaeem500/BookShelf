import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service';
import { RegisterDto } from './dto/register.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  async register(dto: RegisterDto) {
    if (!dto?.email) {
      throw new BadRequestException('Email is required');
    }

    const cleanEmail = dto.email.trim().toLowerCase();
    const cleanUsername = dto.username.trim();

    // 1. Check if email already exists
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existingEmail) {
      throw new ConflictException('Email already registered');
    }

    // 2. Check if username already exists
    const existingUsername = await this.prisma.user.findUnique({
      where: { username: cleanUsername },
    });

    if (existingUsername) {
      throw new ConflictException('Username is already taken');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    try {
      // 3. Save user with both name and username
      const user = await this.prisma.user.create({
        data: {
          name: dto.name,
          username: cleanUsername,
          email: cleanEmail,
          password: hashedPassword,
          verificationCode: otpCode,
          isVerified: false,
        },
      });

      // Send verification email
      try {
        await this.mailService.sendVerificationCode(user.email, otpCode);
      } catch (mailError) {
        console.error('❌ Mail dispatch failed during registration:', mailError);
        throw new InternalServerErrorException(
          `Email send failed: ${mailError instanceof Error ? mailError.message : 'Unknown error'}`,
        );
      }

      return {
        message:
          'Registration successful. Verification code sent to your email.',
        email: user.email,
        username: user.username,
      };
    } catch (error) {
      // Catch concurrent constraint violations from Prisma
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = error.meta?.target as string[];
        if (target?.includes('username')) {
          throw new ConflictException('Username is already taken');
        }
        if (target?.includes('email')) {
          throw new ConflictException('Email already registered');
        }
      }
      throw error;
    }
  }

  async verifyEmail(dto: { email: string; code: string }) {
    if (!dto?.email || !dto?.code) {
      throw new BadRequestException('Email and verification code are required');
    }

    const cleanEmail = dto.email.trim().toLowerCase();
    const inputCode = String(dto.code).trim();

    const user: any = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    const dbCode = String(user.verificationCode || '').trim();

    if (dbCode !== inputCode) {
      throw new BadRequestException('Invalid verification code');
    }

    const updatedUser = await this.prisma.user.update({
      where: { email: cleanEmail },
      data: { isVerified: true, verificationCode: null } as any,
    });

    return this.generateAuthResponse(updatedUser);
  }

  async resendOtp(emailPayload: string | { email: string }) {
    const rawEmail =
      typeof emailPayload === 'string' ? emailPayload : emailPayload?.email;

    if (!rawEmail) {
      throw new BadRequestException('Email is required');
    }

    const cleanEmail = rawEmail.trim().toLowerCase();

    const user: any = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      throw new NotFoundException('Account not found with this email');
    }

    if (user.isVerified) {
      throw new BadRequestException('This account is already verified');
    }

    const newOtpCode = Math.floor(100000 + Math.random() * 900000).toString();

    await this.prisma.user.update({
      where: { email: cleanEmail },
      data: { verificationCode: newOtpCode } as any,
    });

    try {
      await this.mailService.sendVerificationCode(user.email, newOtpCode);
    } catch (mailError) {
      console.error('❌ Resend OTP Email Failed:', mailError);
      throw new InternalServerErrorException(
        `Failed to send email: ${mailError instanceof Error ? mailError.message : 'Unknown error'}`,
      );
    }

    return { message: 'A new verification code has been sent to your email.' };
  }

  async login(dto: { email: string; password: string }) {
    if (!dto?.email || !dto?.password) {
      throw new BadRequestException('Email and password are required');
    }

    const cleanEmail = dto.email.trim().toLowerCase();

    const user: any = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isVerified) {
      throw new ForbiddenException(
        'Please verify your email address before logging in',
      );
    }

    try {
      await this.prisma.notification.create({
        data: {
          userId: user.id,
          type: 'follow', // maps to your frontend icon logic
          actorName: 'System',
          action: 'signed in successfully at',
          target: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          unread: true,
        },
      });
    } catch (notifError) {
      // Non-blocking log so login succeeds even if notification logging fails
      console.error('Failed to create login notification:', notifError);
    }

    return this.generateAuthResponse(user);
  }

  async forgotPassword(email: string) {
    if (!email) {
      throw new BadRequestException('Email is required');
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      return { message: 'If an account exists, a reset link has been sent.' };
    }

    const resetToken = await this.jwtService.signAsync(
      { sub: user.id, email: user.email },
      { expiresIn: '15m' },
    );

    try {
      await this.mailService.sendPasswordResetEmail(user.email, resetToken);
    } catch (mailError) {
      console.error('❌ Password Reset Email Failed:', mailError);
    }

    return { message: 'If an account exists, a reset link has been sent.' };
  }

  async resetPassword(dto: { token: string; password: string }) {
    try {
      const payload = await this.jwtService.verifyAsync(dto.token);
      const userId = payload.sub;

      const hashedPassword = await bcrypt.hash(dto.password, 10);

      await this.prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });

      return { message: 'Password reset successfully' };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }
  }

  async changePassword(
    userId: string,
    dto: { currentPassword: string; newPassword: string },
  ) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User account not found');
    }

    const passwordMatches = await bcrypt.compare(
      dto.currentPassword,
      user.password,
    );

    if (!passwordMatches) {
      throw new BadRequestException('Incorrect current password');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Password updated successfully' };
  }

  private async generateAuthResponse(user: {
    id: string;
    email: string;
    name?: string | null;
    username?: string | null;
  }) {
    const payload = { sub: user.id, email: user.email };
    const token = await this.jwtService.signAsync(payload);

    return {
      access_token: token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name ?? undefined,
        username: user.username ?? undefined,
      },
    };
  }

async deleteAccount(userId: string, dto: { password: string }) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User account not found');
    }

    // Confirm identity via password
    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new BadRequestException('Incorrect password');
    }

    // Delete user (Prisma handles cascading deletion)
    await this.prisma.user.delete({
      where: { id: userId },
    });

    return { message: 'Account deleted successfully' };
  }
}