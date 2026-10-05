import { createParamDecorator, SetMetadata, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import type { ExecutionContext, CanActivate } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { PrismaService } from '../database/prisma.service.js';
import type { Role } from '../generated/prisma/enums.js';

export interface AuthUser { id: string; role: Role }
interface AuthRequest extends Request { user?: AuthUser }
export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthUser => {
  const user = context.switchToHttp().getRequest<AuthRequest>().user;
  if (!user) throw new UnauthorizedException();
  return user;
});

@Injectable()
export class SessionVerifier {
  constructor(private readonly jwt: JwtService, private readonly config: ConfigService, private readonly db: PrismaService) {}
  async verify(token: string): Promise<AuthUser> {
    let payload: { sub?: unknown; sid?: unknown; type?: unknown };
    try { payload = await this.jwt.verifyAsync(token, { secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'), algorithms: ['HS256'], issuer: 'mamihub', audience: 'mamihub-api' }); }
    catch { throw new UnauthorizedException('Invalid access token'); }
    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string' || payload.type !== 'access') throw new UnauthorizedException();
    const session = await this.db.session.findUnique({ where: { id: payload.sid }, include: { user: true } });
    if (!session || session.userId !== payload.sub || session.revokedAt || session.expiresAt <= new Date() || session.user.suspendedAt) throw new UnauthorizedException();
    return { id: session.userId, role: session.user.role };
  }
}
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly verifier: SessionVerifier) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>('public', [context.getHandler(), context.getClass()])) return true;
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException();
    request.user = await this.verifier.verify(authorization.slice(7));
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', [context.getHandler(), context.getClass()]);
    if (!roles?.length) return true;
    const user = context.switchToHttp().getRequest<AuthRequest>().user;
    if (!user || !roles.includes(user.role)) throw new ForbiddenException();
    return true;
  }
}
