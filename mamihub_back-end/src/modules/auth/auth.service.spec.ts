import { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { LoginTicket, OAuth2Client } from 'google-auth-library';
import { createHash } from 'node:crypto';
import type { PrismaService } from '../../database/prisma.service.js';
import type { User } from '../../generated/prisma/client.js';
import type { MailService } from '../mail/mail.service.js';
import { AuthService } from './auth.service.js';

describe('authentication verification and Google password setup', () => {
  const password = 'test-password-123';
  let passwordHash: string;
  beforeAll(async () => { passwordHash = await argon2.hash(password); });
  afterEach(() => vi.restoreAllMocks());

  function fixture(overrides: Partial<User> = {}) {
    const user: User = { id: 'account', email: 'account@example.test', name: 'Test account', role: 'USER', passwordHash,
      googleId: null, emailVerifiedAt: new Date(), suspendedAt: null, avatar: null, avatarUploadId: null,
      location: null, provinceCode: null, provinceName: null, wardCode: null, wardName: null, joinedAt: new Date(), ...overrides };
    const client = {
      user: { findUnique: vi.fn().mockResolvedValue(user), create: vi.fn().mockImplementation(async ({ data }: { data: Partial<User> }) => ({ ...user, ...data })),
        update: vi.fn().mockImplementation(async ({ data }: { data: Partial<User> }) => Object.assign(user, data)) },
      session: { create: vi.fn().mockResolvedValue({}), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      passwordReset: { create: vi.fn().mockResolvedValue({}), findUnique: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    const db = { ...client, $transaction: vi.fn(async (operation: (tx: typeof client) => Promise<unknown>) => operation(client)) };
    const mail = { sendVerification: vi.fn(), sendReset: vi.fn().mockResolvedValue(undefined) };
    const jwt = { signAsync: vi.fn().mockResolvedValue('mock-token') };
    const config = new ConfigService({ JWT_REFRESH_EXPIRES_IN: '7d', JWT_ACCESS_EXPIRES_IN: '15m', JWT_ACCESS_SECRET: 'test-secret', JWT_REFRESH_SECRET: 'test-refresh', PASSWORD_RESET_EXPIRES_IN: '15m', GOOGLE_CLIENT_ID: 'test-client' });
    const service = new AuthService(db as unknown as PrismaService, config, jwt as unknown as JwtService, mail as unknown as MailService);
    return { service, user, db, mail };
  }

  it('opens verification only for a valid password on an unverified account, without creating a session', async () => {
    const f = fixture({ emailVerifiedAt: null });
    const error: unknown = await f.service.login({ email: f.user.email, password }).catch(error => error);
    expect(error).toBeInstanceOf(UnauthorizedException);
    expect((error as UnauthorizedException).getResponse()).toMatchObject({ statusCode: 401, code: 'EMAIL_NOT_VERIFIED' });
    expect(f.db.session.create).not.toHaveBeenCalled();
    expect(f.mail.sendVerification).not.toHaveBeenCalled();
  });

  it.each(['wrong password', 'unknown account', 'suspended account', 'Google without password'])('does not disclose verification status for %s', async scenario => {
    const f = fixture({ emailVerifiedAt: null, ...(scenario === 'suspended account' ? { suspendedAt: new Date() } : {}), ...(scenario === 'Google without password' ? { passwordHash: null, googleId: 'google-account' } : {}) });
    if (scenario === 'unknown account') f.db.user.findUnique.mockResolvedValue(null);
    await expect(f.service.login({ email: f.user.email, password: scenario === 'wrong password' ? 'wrong-password' : password })).rejects.toThrow('Invalid credentials');
    expect(f.db.session.create).not.toHaveBeenCalled();
  });

  it('verified password login succeeds without OTP', async () => {
    const f = fixture();
    expect((await f.service.login({ email: f.user.email, password })).user.emailVerified).toBe(true);
    expect(f.db.session.create).toHaveBeenCalledOnce();
    expect(f.mail.sendVerification).not.toHaveBeenCalled();
  });

  it('verified Google account can set a password through a hashed single-use email token and use both methods', async () => {
    const f = fixture({ passwordHash: null, googleId: 'google-account' });
    await f.service.forgotPassword(f.user.email);
    const [email, token] = f.mail.sendReset.mock.calls[0] as [string, string];
    expect(email).toBe(f.user.email);
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(f.db.passwordReset.create).toHaveBeenCalledWith({ data: expect.objectContaining({ userId: f.user.id, tokenHash: createHash('sha256').update(token).digest('hex') }) });
    f.db.passwordReset.findUnique.mockResolvedValue({ user: f.user, userId: f.user.id, id: 'reset', usedAt: null, expiresAt: new Date(Date.now() + 60000) });
    await f.service.resetPassword(token, password);
    expect(await argon2.verify(f.user.passwordHash ?? '', password)).toBe(true);
    expect(f.user.googleId).toBe('google-account');
    expect(f.db.session.updateMany).toHaveBeenCalledWith({ where: { userId: f.user.id, revokedAt: null }, data: { revokedAt: expect.any(Date) } });
    expect((await f.service.login({ email: f.user.email, password })).user).toMatchObject({ id: f.user.id, hasPassword: true });
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(() => Promise.resolve(new LoginTicket('', { sub: 'google-account', email: f.user.email, email_verified: true, aud: 'test-client', iss: 'accounts.google.com', iat: 0, exp: 9999999999 })));
    expect((await f.service.googleLogin('mock-google-token')).user.id).toBe(f.user.id);
    f.db.passwordReset.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(f.service.resetPassword(token, 'another-password')).rejects.toThrow('Reset token already used');
  });

  it.each([true, false])('links Google to an existing password account with the same email (verified=%s)', async verified => {
    const f = fixture({ emailVerifiedAt: verified ? new Date() : null });
    f.db.user.findUnique.mockResolvedValueOnce(null);
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(() => Promise.resolve(new LoginTicket('', { sub: 'new-google', email: f.user.email.toUpperCase(), email_verified: true, aud: 'test-client', iss: 'accounts.google.com', iat: 0, exp: 9999999999 })));
    expect((await f.service.googleLogin('mock-google-token')).user.id).toBe(f.user.id);
    expect(f.user.googleId).toBe('new-google');
    expect(f.user.emailVerifiedAt).toBeInstanceOf(Date);
    expect(f.user.passwordHash).toBe(verified ? passwordHash : null);
    expect(f.db.user.create).not.toHaveBeenCalled();
  });

  it('rejects Google login when the email is linked to a different Google account', async () => {
    const f = fixture({ googleId: 'other-google' });
    f.db.user.findUnique.mockResolvedValueOnce(null);
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(() => Promise.resolve(new LoginTicket('', { sub: 'new-google', email: f.user.email, email_verified: true, aud: 'test-client', iss: 'accounts.google.com', iat: 0, exp: 9999999999 })));
    await expect(f.service.googleLogin('mock-google-token')).rejects.toThrow('another Google account');
  });

  it.each(['unknown', 'suspended', 'unverified Google'])('keeps recovery response generic and sends no reset for %s', async scenario => {
    const f = fixture({ passwordHash: null, googleId: 'google-account', ...(scenario === 'suspended' ? { suspendedAt: new Date() } : {}), ...(scenario === 'unverified Google' ? { emailVerifiedAt: null } : {}) });
    if (scenario === 'unknown') f.db.user.findUnique.mockResolvedValue(null);
    await expect(f.service.forgotPassword(f.user.email)).resolves.toEqual({ message: 'If the account is eligible, an email has been sent' });
    expect(f.mail.sendReset).not.toHaveBeenCalled();
    expect(f.db.passwordReset.create).not.toHaveBeenCalled();
  });

  it('does not resend verification to a verified account', async () => {
    const f = fixture();
    await f.service.resendVerification(f.user.email);
    expect(f.mail.sendVerification).not.toHaveBeenCalled();
  });
});
