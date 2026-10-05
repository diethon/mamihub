import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transport;
  constructor(private readonly config: ConfigService) {
    this.transport = nodemailer.createTransport({
      host: config.getOrThrow<string>('MAIL_HOST'), port: config.getOrThrow<number>('MAIL_PORT'),
      secure: config.getOrThrow<boolean>('MAIL_SECURE'),
      auth: { user: config.getOrThrow<string>('MAIL_USER'), pass: config.getOrThrow<string>('MAIL_PASSWORD') },
      requireTLS: !config.getOrThrow<boolean>('MAIL_SECURE'),
      connectionTimeout: 10000, socketTimeout: 15000,
    });
  }
  async sendVerification(email: string, code: string): Promise<void> {
    await this.send(email, 'Mamihub — Xác minh email', `Mã xác minh Mamihub của bạn: ${code}. Mã có hiệu lực ${this.config.getOrThrow<string>('EMAIL_VERIFICATION_EXPIRES_IN')}. Không chia sẻ mã này.`);
  }
  async sendReset(email: string, token: string): Promise<void> {
    const link = new URL('/reset-password', this.config.getOrThrow<string>('FRONTEND_URL'));
    link.searchParams.set('token', token);
    await this.send(email, 'Mamihub — Đặt lại mật khẩu', `Đặt lại mật khẩu Mamihub: ${link.toString()}\nLiên kết có hiệu lực ${this.config.getOrThrow<string>('PASSWORD_RESET_EXPIRES_IN')}. Nếu bạn không yêu cầu, hãy bỏ qua thư này.`);
  }
  private async send(to: string, subject: string, text: string): Promise<void> {
    try {
      await this.transport.sendMail({
        from: { name: this.config.getOrThrow<string>('MAIL_FROM_NAME'), address: this.config.getOrThrow<string>('MAIL_FROM_EMAIL') },
        to, subject, text,
      });
    } catch { throw new ServiceUnavailableException('Email service unavailable; please try again'); }
  }
}
