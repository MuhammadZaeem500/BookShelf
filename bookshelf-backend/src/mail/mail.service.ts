import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private resend: Resend;

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  async sendVerificationCode(toEmail: string, code: string) {
    try {
      await this.resend.emails.send({
        from: 'Bookshelf <noreply@booksshelf.me>',
        to: toEmail,
        subject: 'Verify Your Bookshelf Account',
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #C85A2B;">Welcome to Bookshelf!</h2>
            <p>Your verification code is:</p>
            <div style="font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #1A1817; padding: 12px; background: #F2EAE0; display: inline-block; border-radius: 12px;">
              ${code}
            </div>
            <p style="color: #8C837A; font-size: 12px; margin-top: 16px;">This code will expire shortly.</p>
          </div>
        `,
      });
    } catch (error: any) {
      console.error('❌ Resend API Error:', error);
      throw new InternalServerErrorException(
        `Failed to send verification email: ${error.message || 'Unknown error'}`,
      );
    }
  }

  async sendPasswordResetEmail(toEmail: string, resetToken: string) {
    const baseUrl = (
      process.env.FRONTEND_URL || 'http://localhost:3000'
    ).replace(/\/$/, '');
    const resetUrl = `${baseUrl}/auth/reset-password?token=${resetToken}`;

    try {
      await this.resend.emails.send({
        from: 'Bookshelf <noreply@booksshelf.me>',
        to: toEmail,
        subject: 'Reset Your Bookshelf Password',
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #C85A2B;">Reset Password Request</h2>
            <p>Click the link below to set a new password:</p>
            <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #B85024; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 16px 0;">Reset Password</a>
          </div>
        `,
      });
    } catch (error: any) {
      console.error('❌ Resend API Error:', error);
      throw new InternalServerErrorException(
        `Failed to send reset email: ${error.message || 'Unknown error'}`,
      );
    }
  }
}
