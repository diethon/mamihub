import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { MailService } from './mail.service.js';
import { emailLink, orderEmail, resetPasswordEmail, verificationEmail } from './mail.templates.js';
import * as templates from './mail.templates.js';

const transport = vi.hoisted(() => ({ sendMail: vi.fn().mockResolvedValue({ messageId: 'mock' }) }));
vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn(() => transport) } }));
const baseSettings = { MAIL_HOST: 'smtp.example.test', MAIL_PORT: 587, MAIL_SECURE: false, MAIL_USER: 'mock-user', MAIL_PASSWORD: 'mock-password',
  MAIL_FROM_NAME: 'MamiHub', MAIL_FROM_EMAIL: 'no-reply@example.test', EMAIL_VERIFICATION_EXPIRES_IN: '15m', PASSWORD_RESET_EXPIRES_IN: '1h', FRONTEND_URL: 'https://mamihub.example' };
const settings = new ConfigService(baseSettings);
const order = { name: 'Mẹ Mai', orderId: 'order-123', createdAt: new Date('2026-10-08T08:00:00Z'), paymentMethod: 'COD',
  items: [{ productName: 'Xe đẩy', quantity: 2, unitPrice: 100000 }], subtotal: 200000, shipping: 30000, discountAmount: 20000, total: 210000, url: 'https://mamihub.example/orders/order-123' };

describe('branded mail and mocked SMTP', () => {
  beforeEach(() => { vi.clearAllMocks(); transport.sendMail.mockResolvedValue({ messageId: 'mock' }); });
  afterEach(() => vi.restoreAllMocks());
  it('retains Gmail STARTTLS authentication independently from From/Reply-To', async () => {
    const gmail = 'synthetic-mamihub@gmail.com'; // Mock transporter only, no real mailbox/delivery.
    const config = new ConfigService({ ...baseSettings, MAIL_HOST: 'smtp.gmail.com', MAIL_USER: gmail, MAIL_FROM_EMAIL: gmail,
      MAIL_REPLY_TO: gmail, SUPPORT_EMAIL: gmail });
    await new MailService(config).sendVerification('buyer@example.test', '123456');
    expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({ host: 'smtp.gmail.com', port: 587, secure: false, requireTLS: true,
      auth: { user: gmail, pass: 'mock-password' } }));
    expect(transport.sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: { name: 'MamiHub', address: gmail }, replyTo: gmail, to: 'buyer@example.test' }));
  });
  it('supports a different authorized provider identity/reply inbox without changing OTP/reset/order recipients', async () => {
    const mail = new MailService(new ConfigService({ ...baseSettings, MAIL_HOST: 'provider.example.test', MAIL_PORT: 465, MAIL_SECURE: true,
      MAIL_USER: 'smtp-auth-user', MAIL_FROM_EMAIL: 'noreply@example.test', MAIL_REPLY_TO: 'support@example.test', SUPPORT_EMAIL: 'support@example.test' }));
    await mail.sendVerification('otp-buyer@example.test', '123456');
    await mail.sendReset('reset-buyer@example.test', 'private-reset-fixture');
    await mail.sendOrderConfirmation('buyer@example.test', order);
    await mail.sendSellerOrderNotification('seller@example.test', order);
    expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({ secure: true, requireTLS: false, port: 465, auth: { user: 'smtp-auth-user', pass: 'mock-password' } }));
    expect(transport.sendMail.mock.calls.map(([message]) => message.to)).toEqual(['otp-buyer@example.test', 'reset-buyer@example.test', 'buyer@example.test', 'seller@example.test']);
    for (const [message] of transport.sendMail.mock.calls) {
      expect(message).toMatchObject({ from: { name: 'MamiHub', address: 'noreply@example.test' }, replyTo: 'support@example.test' });
      expect(message).not.toHaveProperty('cc'); expect(message).not.toHaveProperty('bcc');
    }
    expect(transport.sendMail.mock.calls[0][0].text).toContain('123456');
    expect(transport.sendMail.mock.calls[1][0].text).toContain('private-reset-fixture');
  });
  it.each([undefined, '', '  '])('omits optional Reply-To (%s) instead of using support/auth as a recipient or fallback', async replyTo => {
    const mail = new MailService(new ConfigService({ ...baseSettings, SUPPORT_EMAIL: 'support@example.test', MAIL_REPLY_TO: replyTo }));
    await mail.sendOrderConfirmation('buyer@example.test', order);
    const message = transport.sendMail.mock.calls[0][0];
    expect(message).toMatchObject({ from: { name: 'MamiHub', address: 'no-reply@example.test' }, to: 'buyer@example.test' });
    expect(message).not.toHaveProperty('replyTo');
    expect(JSON.stringify(message)).not.toContain('support@example.test');
  });
  it('allowlists content so a compromised template payload cannot override sender/reply/recipient headers', async () => {
    const spoofed = { ...verificationEmail('123456', '15m'), from: 'attacker@example.test', replyTo: 'attacker@example.test', to: 'support@example.test', bcc: 'attacker@example.test' };
    vi.spyOn(templates, 'verificationEmail').mockReturnValue(spoofed);
    const mail = new MailService(new ConfigService({ ...baseSettings, MAIL_REPLY_TO: 'configured@example.test' }));
    await mail.sendVerification('buyer@example.test', '123456');
    const message = transport.sendMail.mock.calls[0][0];
    expect(message).toMatchObject({ from: { name: 'MamiHub', address: 'no-reply@example.test' }, replyTo: 'configured@example.test', to: 'buyer@example.test' });
    expect(message).not.toHaveProperty('bcc'); expect(JSON.stringify(message)).not.toContain('attacker@example.test');
  });
  it('sends a prominent OTP and equivalent text fallback without changing expiration', async () => {
    await new MailService(settings).sendVerification('buyer@example.test', '123456');
    expect(transport.sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: 'buyer@example.test', text: expect.stringContaining('123456'), html: expect.stringContaining('15 phút') }));
    const message = transport.sendMail.mock.calls[0][0];
    expect(message.html).toContain('MÃ XÁC MINH CỦA BẠN'); expect(message.html).toContain('Không chia sẻ');
    expect(message.text).toContain('15 phút'); expect(message).not.toHaveProperty('bcc');
    expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({ requireTLS: true, connectionTimeout: 10000, socketTimeout: 15000 }));
  });
  it('creates the actual reset route with an encoded token in both MIME alternatives', async () => {
    await new MailService(settings).sendReset('buyer@example.test', 'secret&token');
    const message = transport.sendMail.mock.calls[0][0];
    expect(message.html).toContain('https://mamihub.example/reset-password?token=secret%26token');
    expect(message.html).toContain('1 giờ'); expect(message.text).toContain('secret%26token');
  });
  it('uses separate buyer and seller subjects, COD wording and scoped totals', async () => {
    const mail = new MailService(settings);
    await mail.sendOrderConfirmation('buyer@example.test', order);
    await mail.sendSellerOrderNotification('seller@example.test', { ...order, name: 'Mẹ Lan', url: 'https://mamihub.example/profile?tab=orders' });
    expect(transport.sendMail.mock.calls[0][0]).toMatchObject({ to: 'buyer@example.test', subject: 'MamiHub — Xác nhận đặt hàng', html: expect.stringContaining('210.000đ') });
    expect(transport.sendMail.mock.calls[1][0]).toMatchObject({ to: 'seller@example.test', subject: 'MamiHub — Bạn có đơn hàng mới', html: expect.stringContaining('Giá trị nhóm hàng') });
    expect(transport.sendMail.mock.calls[0][0].html).toContain('không phải xác nhận đã thanh toán');
  });
  it('escapes user/product content and links instead of rendering arbitrary HTML', () => {
    const rendered = orderEmail({ ...order, name: '<img src=x onerror=alert(1)>', orderId: '<script>x</script>', items: [{ productName: '<script>bad()</script>', quantity: 1, unitPrice: 100000 }] }, 'BUYER');
    expect(rendered.html).not.toMatch(/<script>|<img src=x/); expect(rendered.html).toContain('&lt;script&gt;bad()&lt;/script&gt;');
    expect(rendered.text).toContain('<script>bad()</script>');
    expect(() => orderEmail({ ...order, url: 'javascript:alert(1)' }, 'SELLER')).toThrow();
    expect(() => emailLink('https://mamihub.example', '//attacker.example')).toThrow();
    expect(() => resetPasswordEmail('https://user:secret@attacker.example', '15m')).toThrow();
  });
  it.each(['0m', 'forever', '15 minutes'])('rejects invalid duration %s', duration => expect(() => verificationEmail('123456', duration)).toThrow());
  it('rejects unsafe code formats and sanitizes SMTP failures without leaking secrets', async () => {
    expect(() => verificationEmail('<script>', '15m')).toThrow();
    transport.sendMail.mockRejectedValue(new Error('private SMTP credentials mock-password'));
    await expect(new MailService(settings).sendVerification('buyer@example.test', '123456')).rejects.toThrow('Chưa thể gửi email.');
    try { await new MailService(settings).sendReset('buyer@example.test', 'private-token'); }
    catch (error) { expect(String(error)).not.toMatch(/mock-password|private-token|credentials/); }
  });
});
