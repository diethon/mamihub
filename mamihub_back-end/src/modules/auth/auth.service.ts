import { BadRequestException, ConflictException, Injectable, UnauthorizedException, HttpException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, createHmac, randomBytes, randomInt, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { OAuth2Client } from 'google-auth-library';
import { PrismaService } from '../../database/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { userView } from '../../common/serializers.js';
import type { User } from '../../generated/prisma/client.js';
import type { LoginDto, RegisterDto } from './auth.dto.js';
import { writeAdminAudit } from '../admin/admin-audit.js';

export function durationSeconds(value: string): number {
  const match = /^([1-9]\d*)(s|m|h|d)$/.exec(value);
  if (!match) throw new Error('Invalid configured duration');
  const units: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return Number(match[1]) * units[match[2]];
}
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const genericMessage = { message: 'If the account is eligible, an email has been sent' };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly google = new OAuth2Client();
  private readonly dummyHash = argon2.hash(randomBytes(32));
  constructor(private readonly db: PrismaService, private readonly config: ConfigService, private readonly jwt: JwtService, private readonly mail: MailService) {}

  async register(dto: RegisterDto) {
    if (await this.db.user.findUnique({ where: { email: dto.email } })) throw new ConflictException('Email already registered');
    const user = await this.db.user.create({ data: { email: dto.email, name: dto.name.trim(), passwordHash: await argon2.hash(dto.password) } });
    await this.resendVerification(user.email);
    return { user: userView(user, true), message: 'Check your email to verify your account' };
  }
  async login(dto: LoginDto) {
    const user = await this.db.user.findUnique({ where: { email: dto.email } });
    const valid = await argon2.verify(user?.passwordHash ?? await this.dummyHash, dto.password);
    if (!user || !valid || user.suspendedAt) throw new UnauthorizedException('Invalid credentials');
    if (!user.emailVerifiedAt) throw new UnauthorizedException({ statusCode: 401, code: 'EMAIL_NOT_VERIFIED', message: 'Vui lòng xác minh email để đăng nhập.' });
    return this.createSession(user);
  }
  private async tokens(user: User, sessionId: string) {
    const options = { algorithm: 'HS256' as const, issuer: 'mamihub', audience: 'mamihub-api' };
    const refreshSeconds = durationSeconds(this.config.getOrThrow<string>('JWT_REFRESH_EXPIRES_IN'));
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync({ sub: user.id, sid: sessionId, role: user.role, type: 'access' }, { ...options, secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'), expiresIn: durationSeconds(this.config.getOrThrow<string>('JWT_ACCESS_EXPIRES_IN')), jwtid: randomUUID() }),
      this.jwt.signAsync({ sub: user.id, sid: sessionId, type: 'refresh' }, { ...options, secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'), expiresIn: refreshSeconds, jwtid: randomUUID() }),
    ]);
    return { accessToken, refreshToken, expiresAt: new Date(Date.now() + refreshSeconds * 1000), user: userView(user, true) };
  }
  private async createSession(user: User) {
    const sessionId = randomUUID();
    const result = await this.tokens(user, sessionId);
    if (user.role === 'ADMIN') await this.db.$transaction(async tx => {
      await tx.session.create({ data: { id: sessionId, userId: user.id, tokenHash: hashToken(result.refreshToken), expiresAt: result.expiresAt } });
      await writeAdminAudit(tx, user.id, 'LOGIN_ADMIN', 'AUTH', user.id, user.name);
    });
    else await this.db.session.create({ data: { id: sessionId, userId: user.id, tokenHash: hashToken(result.refreshToken), expiresAt: result.expiresAt } });
    return { accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user };
  }
  private async refreshPayload(token: string): Promise<{ sub: string; sid: string }> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: unknown; sid: unknown; type: unknown }>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'), algorithms: ['HS256'], issuer: 'mamihub', audience: 'mamihub-api',
      });
      if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string' || payload.type !== 'refresh') throw new Error();
      return { sub: payload.sub, sid: payload.sid };
    } catch { throw new UnauthorizedException('Invalid refresh token'); }
  }
  async refresh(token: string) {
    const payload = await this.refreshPayload(token);
    const session = await this.db.session.findUnique({ where: { id: payload.sid }, include: { user: true } });
    if (!session || session.userId !== payload.sub || session.revokedAt || session.expiresAt <= new Date() || session.user.suspendedAt) throw new UnauthorizedException();
    if (session.tokenHash !== hashToken(token)) {
      await this.db.session.updateMany({ where: { id: session.id, revokedAt: null }, data: { revokedAt: new Date() } });
      throw new UnauthorizedException('Refresh token reused');
    }
    const next = await this.tokens(session.user, session.id);
    const updated = await this.db.session.updateMany({ where: { id: session.id, tokenHash: hashToken(token), revokedAt: null, expiresAt: { gt: new Date() } }, data: { tokenHash: hashToken(next.refreshToken), expiresAt: next.expiresAt } });
    if (updated.count !== 1) throw new UnauthorizedException('Session already rotated');
    return { accessToken: next.accessToken, refreshToken: next.refreshToken, user: next.user };
  }
  async logout(token: string) {
    const payload = await this.refreshPayload(token);
    await this.db.session.updateMany({ where: { id: payload.sid, userId: payload.sub, tokenHash: hashToken(token) }, data: { revokedAt: new Date() } });
    return { message: 'Logged out' };
  }
  private verificationHash(email: string, code: string): string {
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_ACCESS_SECRET')).update(`${email}:${code}`).digest('hex');
  }
  async resendVerification(email: string) {
    const code = String(randomInt(100000, 1000000));
    const eligible = await this.db.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { email } });
      if (!user || user.emailVerifiedAt || user.suspendedAt) return false;
      const previous = await tx.emailVerification.findFirst({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } });
      const cooldown = this.config.getOrThrow<number>('EMAIL_VERIFICATION_RESEND_COOLDOWN');
      if (previous && Date.now() - previous.createdAt.getTime() < cooldown * 1000) throw new HttpException('Please wait before requesting another code', 429);
      await tx.emailVerification.deleteMany({ where: { userId: user.id } });
      await tx.emailVerification.create({ data: { userId: user.id, tokenHash: this.verificationHash(email, code), expiresAt: new Date(Date.now() + durationSeconds(this.config.getOrThrow<string>('EMAIL_VERIFICATION_EXPIRES_IN')) * 1000) } });
      return true;
    }, { isolationLevel: 'Serializable' });
    if (eligible) await this.mail.sendVerification(email, code);
    return genericMessage;
  }
  async verifyEmail(email: string, code: string) {
    const verified = await this.db.$transaction(async tx => {
      const record = await tx.emailVerification.findFirst({ where: { user: { email } }, orderBy: { createdAt: 'desc' }, include: { user: true } });
      if (!record || record.usedAt || record.expiresAt <= new Date() || record.user.suspendedAt || record.attempts >= 5) return false;
      const checked = await tx.emailVerification.updateMany({ where: { id: record.id, attempts: record.attempts, usedAt: null }, data: { attempts: { increment: 1 } } });
      if (checked.count !== 1) return false;
      if (record.tokenHash !== this.verificationHash(email, code)) return false;
      await tx.emailVerification.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } });
      return true;
    }, { isolationLevel: 'Serializable' });
    if (!verified) throw new BadRequestException('Invalid, used or expired verification code');
    return { message: 'Email verified' };
  }
  async forgotPassword(email: string) {
    const user = await this.db.user.findUnique({ where: { email } });
    if (user && !user.suspendedAt && (user.passwordHash || (user.googleId && user.emailVerifiedAt))) {
      const token = randomBytes(32).toString('hex');
      await this.db.$transaction(async tx => {
        await tx.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });
        await tx.passwordReset.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + durationSeconds(this.config.getOrThrow<string>('PASSWORD_RESET_EXPIRES_IN')) * 1000) } });
      });
      await this.mail.sendReset(email, token).catch(() => { this.logger.warn('Password reset email delivery failed'); });
    }
    return genericMessage;
  }
  async resetPassword(token: string, password: string) {
    const passwordHash = await argon2.hash(password);
    await this.db.$transaction(async tx => {
      const reset = await tx.passwordReset.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
      if (!reset || reset.usedAt || reset.expiresAt <= new Date() || reset.user.suspendedAt) throw new BadRequestException('Invalid or expired reset token');
      const used = await tx.passwordReset.updateMany({ where: { id: reset.id, usedAt: null }, data: { usedAt: new Date() } });
      if (used.count !== 1) throw new BadRequestException('Reset token already used');
      await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
      await tx.passwordReset.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: new Date() } });
      await tx.session.updateMany({ where: { userId: reset.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    }, { isolationLevel: 'Serializable' });
    return { message: 'Password reset; sign in again' };
  }
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.db.user.findUnique({ where: { id: userId } });
    if (!user?.passwordHash || !await argon2.verify(user.passwordHash, currentPassword)) throw new BadRequestException('Current password is incorrect');
    if (currentPassword === newPassword) throw new BadRequestException('New password must differ');
    const passwordHash = await argon2.hash(newPassword);
    await this.db.$transaction(async tx => {
      const updated = await tx.user.updateMany({ where: { id: userId, passwordHash: user.passwordHash, suspendedAt: null }, data: { passwordHash } });
      if (updated.count !== 1) throw new BadRequestException('Password changed concurrently; sign in again');
      await tx.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
      await tx.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
    });
    return { message: 'Password changed; sign in again' };
  }
  async googleLogin(credential: string) {
    let identity;
    try {
      const ticket = await this.google.verifyIdToken({ idToken: credential, audience: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID') });
      identity = ticket.getPayload();
    } catch { throw new UnauthorizedException('Invalid Google credential'); }
    if (!identity?.sub || !identity.email || !identity.email_verified) throw new UnauthorizedException('Google email must be verified');
    const email = identity.email.toLowerCase();
    let user = await this.db.user.findUnique({ where: { googleId: identity.sub } });
    if (!user) {
      const existing = await this.db.user.findUnique({ where: { email } });
      if (existing?.googleId) throw new ConflictException('Email already linked to another Google account');
      if (existing) {
        // Google proved inbox ownership. If we never verified it, a password may belong to whoever pre-registered this email: drop it.
        const unverified = !existing.emailVerifiedAt;
        user = await this.db.$transaction(async tx => {
          if (unverified) await tx.session.updateMany({ where: { userId: existing.id, revokedAt: null }, data: { revokedAt: new Date() } });
          return tx.user.update({ where: { id: existing.id }, data: { googleId: identity.sub, emailVerifiedAt: existing.emailVerifiedAt ?? new Date(), ...(unverified ? { passwordHash: null } : {}) } });
        });
      } else {
        user = await this.db.user.create({ data: { email, googleId: identity.sub, name: identity.name ?? email.split('@')[0], avatar: identity.picture, emailVerifiedAt: new Date() } });
      }
    }
    if (user.suspendedAt) throw new UnauthorizedException();
    return this.createSession(user);
  }
}
