import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { emailLink, orderEmail, resetPasswordEmail, verificationEmail } from './mail.templates.js';
import type { EmailContent, OrderEmailData } from './mail.templates.js';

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
    await this.send(email, verificationEmail(code, this.config.getOrThrow<string>('EMAIL_VERIFICATION_EXPIRES_IN')));
  }
  async sendReset(email: string, token: string): Promise<void> {
    const link = emailLink(this.config.getOrThrow<string>('FRONTEND_URL'), '/reset-password');
    link.searchParams.set('token', token);
    await this.send(email, resetPasswordEmail(link.toString(), this.config.getOrThrow<string>('PASSWORD_RESET_EXPIRES_IN')));
  }
  async sendOrderConfirmation(email: string, data: OrderEmailData): Promise<void> { await this.send(email, orderEmail(data, 'BUYER')); }
  async sendSellerOrderNotification(email: string, data: OrderEmailData): Promise<void> { await this.send(email, orderEmail(data, 'SELLER')); }
  private async send(to: string, content: EmailContent): Promise<void> {
    try {
      const replyTo = this.config.get<string>('MAIL_REPLY_TO')?.trim();
      await this.transport.sendMail({
        from: { name: this.config.getOrThrow<string>('MAIL_FROM_NAME'), address: this.config.getOrThrow<string>('MAIL_FROM_EMAIL') },
        to, subject: content.subject, text: content.text, html: content.html,
        ...(replyTo ? { replyTo } : {}),
      });
    } catch { throw new ServiceUnavailableException('Chưa thể gửi email. Vui lòng thử lại sau.'); }
  }
}
