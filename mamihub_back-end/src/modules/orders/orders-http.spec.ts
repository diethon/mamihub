import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtAuthGuard } from '../../common/auth.js';
import type { SessionVerifier } from '../../common/auth.js';
import { configureApp } from '../../configure-app.js';
import { OrdersController, SellerOrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { SellerOrderActionDto, InspectionDto } from './orders.dto.js';

describe('order action HTTP contract and authentication', () => {
  let app: INestApplication;
  const service = { sellerAction: vi.fn().mockResolvedValue({ message: 'Updated' }), inspect: vi.fn().mockResolvedValue({ id: 'order' }), cancel: vi.fn().mockResolvedValue({ id: 'order' }) };
  beforeAll(async () => {
    Reflect.defineMetadata('design:paramtypes', [OrdersService], OrdersController);
    Reflect.defineMetadata('design:paramtypes', [OrdersService], SellerOrdersController);
    Reflect.defineMetadata('design:paramtypes', [Object, String, SellerOrderActionDto], SellerOrdersController.prototype, 'action');
    Reflect.defineMetadata('design:paramtypes', [Object, String, InspectionDto], OrdersController.prototype, 'inspect');
    Reflect.defineMetadata('design:paramtypes', [Object, String, String, InspectionDto], OrdersController.prototype, 'inspectSeller');
    const module = await Test.createTestingModule({ controllers: [OrdersController, SellerOrdersController], providers: [
      { provide: OrdersService, useValue: service }, { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'http://localhost:5173' }) },
    ] }).compile();
    app = module.createNestApplication({ logger: false });
    const verifier = { verify: vi.fn().mockResolvedValue({ id: 'authenticated-user', role: 'USER' }) };
    app.useGlobalGuards(new JwtAuthGuard(new Reflector(), verifier as unknown as SessionVerifier));
    configureApp(app); await app.init();
  });
  afterAll(async () => { await app?.close(); });
  beforeEach(() => { Object.values(service).forEach(mock => mock.mockClear()); });
  it.each(['/api/seller/orders/order/action', '/api/orders/order/cancel', '/api/orders/order/inspection', '/api/orders/order/sellers/seller/inspection'])('requires authentication for %s', async path => {
    await request(app.getHttpServer()).post(path).send({}).expect(401);
    expect(service.sellerAction).not.toHaveBeenCalled(); expect(service.inspect).not.toHaveBeenCalled(); expect(service.cancel).not.toHaveBeenCalled();
  });
  it.each(['ACCEPT', 'REJECT', 'SHIP', 'RECEIVE_RETURN'])('normal USER can perform seller action %s using authenticated identity', async action => {
    await request(app.getHttpServer()).post('/api/seller/orders/order/action').set('Authorization', 'Bearer test').send({ action }).expect(201);
    expect(service.sellerAction).toHaveBeenCalledWith('authenticated-user', 'order', action);
  });
  it.each([{ action: 'DELIVERED' }, { action: 'SHIP', sellerId: 'forged' }, { action: 'SHIP', userId: 'forged' }, { action: 'SHIP', role: 'ADMIN' }])('rejects invalid actions or forged authority', async payload => {
    await request(app.getHttpServer()).post('/api/seller/orders/order/action').set('Authorization', 'Bearer test').send(payload).expect(400);
    expect(service.sellerAction).not.toHaveBeenCalled();
  });
  it('passes the target seller group but derives buyer identity from the session', async () => {
    await request(app.getHttpServer()).post('/api/orders/order/sellers/seller/inspection').set('Authorization', 'Bearer test').send({ accepted: true }).expect(201);
    expect(service.inspect).toHaveBeenCalledWith('authenticated-user', 'order', true, 'seller');
    await request(app.getHttpServer()).post('/api/orders/order/sellers/seller/cancel').set('Authorization', 'Bearer test').send({}).expect(201);
    expect(service.cancel).toHaveBeenCalledWith('authenticated-user', 'order', 'seller');
  });
});
