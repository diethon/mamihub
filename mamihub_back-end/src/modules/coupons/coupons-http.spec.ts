import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtAuthGuard, RolesGuard, type SessionVerifier } from '../../common/auth.js';
import { configureApp } from '../../configure-app.js';
import { CouponsController } from './coupons.controller.js';
import { CouponsService } from './coupons.service.js';
import { CreateCouponDto, UpdateCouponDto, CouponQueryDto } from './coupons.dto.js';
const input = { name: 'Ưu đãi tháng 10', code: ' mami20 ', sourceType: 'PLATFORM', discountType: 'PERCENTAGE', discountValue: 20, maxDiscountAmount: 100000, minOrderAmount: 300000, usageLimit: 100, usageLimitPerUser: 1, targetType: 'ALL_USERS', startAt: '2026-10-01T00:00:00Z', endAt: '2026-11-01T00:00:00Z', status: 'ACTIVE' };
describe('coupon admin HTTP contract', () => {
  let app: INestApplication; const service = { list: vi.fn().mockResolvedValue({ items: [], total: 0 }), get: vi.fn().mockResolvedValue({}), create: vi.fn().mockResolvedValue({ id: 'coupon' }), update: vi.fn().mockResolvedValue({}) };
  beforeAll(async () => {
    Reflect.defineMetadata('design:paramtypes', [CouponQueryDto], CouponsController.prototype, 'list');
    Reflect.defineMetadata('design:paramtypes', [Object, CreateCouponDto], CouponsController.prototype, 'create');
    Reflect.defineMetadata('design:paramtypes', [Object, String, UpdateCouponDto], CouponsController.prototype, 'update');
    const module = await Test.createTestingModule({ controllers: [CouponsController], providers: [{ provide: CouponsService, useValue: service }, { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'http://localhost:5173' }) }] }).compile();
    app = module.createNestApplication({ logger: false }); const verifier = { verify: vi.fn(async (token: string) => ({ id: 'authenticated-admin', role: token === 'admin' ? 'ADMIN' : 'USER' })) };
    app.useGlobalGuards(new JwtAuthGuard(new Reflector(), verifier as unknown as SessionVerifier), new RolesGuard(new Reflector())); configureApp(app); await app.init();
  });
  afterAll(async () => app?.close());
  it('requires ADMIN independently of client UI', async () => {
    await request(app.getHttpServer()).get('/api/admin/coupons').expect(401);
    await request(app.getHttpServer()).post('/api/admin/coupons').set('Authorization', 'Bearer user').send(input).expect(403);
    await request(app.getHttpServer()).patch('/api/admin/coupons/c').set('Authorization', 'Bearer user').send({ status: 'DISABLED' }).expect(403);
  });
  it('normalizes code and gets actor from authenticated request', async () => {
    await request(app.getHttpServer()).post('/api/admin/coupons').set('Authorization', 'Bearer admin').send(input).expect(201);
    expect(service.create).toHaveBeenCalledWith('authenticated-admin', expect.objectContaining({ code: 'MAMI20' }));
  });
  it.each([{ actorId: 'spoofed' }, { sourceType: 'SELLER' }, { discountValue: '50.000đ' }, { code: 'BAD CODE!' }, { usedCount: 100 }, { status: 'UNKNOWN' }])('rejects unsupported/client-authoritative fields %j', async invalid => {
    await request(app.getHttpServer()).post('/api/admin/coupons').set('Authorization', 'Bearer admin').send({ ...input, ...invalid }).expect(400);
  });
});
