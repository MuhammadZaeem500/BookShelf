import {
  Controller,
  Post,
  Body,
  Delete,
  UseGuards,
  Request,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Request() req: any) {
    return this.authService.register(dto, req.ip || req.socket?.remoteAddress);
  }

  @Post('verify-email')
  async verifyEmail(@Body() dto: { email: string; code: string }) {
    return this.authService.verifyEmail(dto);
  }

  @Post('login')
  async login(@Body() dto: { email: string; password: string }, @Request() req: any) {
    return this.authService.login(dto, req.ip || req.socket?.remoteAddress);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() body: { email: string } | string) {
    const email = typeof body === 'string' ? body : body?.email;
    if (!email) throw new BadRequestException('Email is required');
    return this.authService.forgotPassword(email);
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: { token: string; password: string }) {
    return this.authService.resetPassword(dto);
  }

  @Post('resend-otp')
  async resendOtp(@Body() body: { email: string } | string) {
    const email = typeof body === 'string' ? body : body?.email;
    if (!email) throw new BadRequestException('Email is required');
    return this.authService.resendOtp(email);
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePassword(
    @Request() req: any,
    @Body() dto: { currentPassword: string; newPassword: string },
  ) {
    const userId = req.user?.id || req.user?.sub || req.user?.userId;

    if (!userId) {
      throw new UnauthorizedException('Invalid token payload');
    }

    return this.authService.changePassword(userId, dto);
  }
  @UseGuards(JwtAuthGuard)
  @Delete('account')
  async deleteAccount(@Request() req: any, @Body() dto: DeleteAccountDto) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;

    if (!userId) {
      throw new UnauthorizedException('Invalid token payload');
    }

    return this.authService.deleteAccount(userId, dto);
  }
}
