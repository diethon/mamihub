import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtAuthGuard, RolesGuard, type SessionVerifier } from '../../common/auth.js';
import { configureApp } from '../../configure-app.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { AdminCancelOrderDto } from './admin.dto.js';
import { AdminUserQueryDto, AdminListingQueryDto, AdminOrderQueryDto, AdminReportQueryDto, AdminDashboardQueryDto, ReviewReportDto } from './admin.dto.js';

describe('admin portal HTTP authorization and filters', () => {
  let app: INestApplication;
  const orderActions = { adminCancelGroup: vi.fn().mockResolvedValue({ message: 'Cancelled' }) };
  const service = { stats: vi.fn().mockResolvedValue({}), dashboard: vi.fn().mockResolvedValue({}), users: vi.fn().mockResolvedValue({}), user: vi.fn().mockResolvedValue({}), listings: vi.fn().mockResolvedValue({}), listing: vi.fn().mockResolvedValue({}), orders: vi.fn().mockResolvedValue({}), order: vi.fn().mockResolvedValue({}), reports: vi.fn().mockResolvedValue({}), reviewReport: vi.fn().mockResolvedValue({}) };
  beforeAll(async () => {
    Reflect.defineMetadata('design:paramtypes', [AdminService, OrdersService], AdminController);
    Reflect.defineMetadata('design:paramtypes', [Object, String, String, AdminCancelOrderDto], AdminController.prototype, 'cancelOrderGroup');
    for (const [name, types] of [['users', [AdminUserQueryDto]], ['products', [AdminListingQueryDto]], ['orders', [AdminOrderQueryDto]], ['reports', [AdminReportQueryDto]], ['dashboard', [AdminDashboardQueryDto]], ['report', [Object, String, ReviewReportDto]]] as const) Reflect.defineMetadata('design:paramtypes', types, AdminController.prototype, name);
    const module = await Test.createTestingModule({ controllers: [AdminController], providers: [{ provide: AdminService, useValue: service }, { provide: OrdersService, useValue: orderActions }, { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'http://localhost:5173' }) }] }).compile();
    app = module.createNestApplication({ logger: false });
    const verifier = { verify: vi.fn(async (token: string) => ({ id: 'actor', role: token === 'admin' ? 'ADMIN' : 'USER' })) };
    app.useGlobalGuards(new JwtAuthGuard(new Reflector(), verifier as unknown as SessionVerifier), new RolesGuard(new Reflector())); configureApp(app); await app.init();
  });
  afterAll(async () => app?.close());
  it('allows only admin to cancel a seller group with a validated reason and authenticated identity', async () => {
    const path = '/api/admin/orders/order/sellers/seller/cancel';
    await request(app.getHttpServer()).post(path).send({ reason: 'Seller suspended' }).expect(401);
    await request(app.getHttpServer()).post(path).set('Authorization', 'Bearer user').send({ reason: 'Seller suspended' }).expect(403);
    for (const body of [{}, { reason: '  ' }, { reason: 'ok' }, { reason: 'Seller suspended', actorId: 'forged' }]) {
      await request(app.getHttpServer()).post(path).set('Authorization', 'Bearer admin').send(body).expect(400);
    }
    expect(orderActions.adminCancelGroup).not.toHaveBeenCalled();
    await request(app.getHttpServer()).post(path).set('Authorization', 'Bearer admin').send({ reason: '  Seller suspended  ' }).expect(201);
    expect(orderActions.adminCancelGroup).toHaveBeenCalledExactlyOnceWith('actor', 'order', 'seller', 'Seller suspended');
  });
  it.each(['stats', 'dashboard', 'users', 'users/u', 'products', 'products/p', 'orders', 'orders/o', 'reports', 'reports/r', 'audit-logs'])('protects /admin/%s for anonymous and non-admin', async path => {
    await request(app.getHttpServer()).get(`/api/admin/${path}`).expect(401);
    await request(app.getHttpServer()).get(`/api/admin/${path}`).set('Authorization', 'Bearer user').expect(403);
  });
  it('passes validated filters for authenticated admin', async () => {
    await request(app.getHttpServer()).get('/api/admin/users?role=USER&accountStatus=SUSPENDED&page=2').set('Authorization', 'Bearer admin').expect(200);
    expect(service.users).toHaveBeenCalledWith(expect.objectContaining({ role: 'USER', accountStatus: 'SUSPENDED', page: 2 }));
    await request(app.getHttpServer()).get('/api/admin/products?listingType=INVALID').set('Authorization', 'Bearer admin').expect(400);
    await request(app.getHttpServer()).get('/api/admin/dashboard?days=1000000').set('Authorization', 'Bearer admin').expect(400);
  });
  it('allows processing status only for administrators', async () => {
    await request(app.getHttpServer()).patch('/api/admin/reports/r').set('Authorization', 'Bearer user').send({ status: 'PROCESSING' }).expect(403);
    await request(app.getHttpServer()).patch('/api/admin/reports/r').set('Authorization', 'Bearer admin').send({ status: 'PROCESSING' }).expect(200);
    expect(service.reviewReport).toHaveBeenCalledWith('r', 'PROCESSING', 'actor');
  });
});
