import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { configureApp } from '../../configure-app.js';
import { JwtAuthGuard, type SessionVerifier } from '../../common/auth.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { CartController } from '../cart/cart.controller.js';
import { CartService } from '../cart/cart.service.js';
import { CheckoutDto, QuoteDto } from '../cart/cart.dto.js';

describe('new transaction HTTP contracts prohibit coupon/voucher authority', () => {
  let app: INestApplication;
  const orders = { create: vi.fn().mockResolvedValue({ id: 'order', discountAmount: 0 }) };
  const cart = { quote: vi.fn().mockResolvedValue({ subtotal: 100, shipping: 0, voucherDiscount: 0, total: 100 }) };
  const body = { addressId: 'address', productIds: ['listing'], paymentMethod: 'COD' };
  beforeAll(async () => {
    Reflect.defineMetadata('design:paramtypes', [OrdersService], OrdersController);
    Reflect.defineMetadata('design:paramtypes', [CartService], CartController);
    Reflect.defineMetadata('design:paramtypes', [Object, CheckoutDto, Object], OrdersController.prototype, 'create');
    Reflect.defineMetadata('design:paramtypes', [Object, QuoteDto, Object], CartController.prototype, 'quote');
    const module = await Test.createTestingModule({ controllers: [OrdersController, CartController], providers: [
      { provide: OrdersService, useValue: orders }, { provide: CartService, useValue: cart },
      { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'http://localhost:5173' }) },
    ] }).compile();
    app = module.createNestApplication({ logger: false });
    const verifier = { verify: vi.fn().mockResolvedValue({ id: 'buyer', role: 'USER' }) };
    app.useGlobalGuards(new JwtAuthGuard(new Reflector(), verifier as unknown as SessionVerifier));
    configureApp(app); await app.init();
  });
  afterAll(async () => { await app?.close(); });
  beforeEach(() => { orders.create.mockClear(); cart.quote.mockClear(); });
  it.each(['MAMI50', '', null, 0, false, [], {}])('rejects body couponCode before calling services (%j)', async couponCode => {
    await request(app.getHttpServer()).post('/api/orders').set('Authorization', 'Bearer test').send({ ...body, couponCode }).expect(400);
    await request(app.getHttpServer()).post('/api/cart/quote').set('Authorization', 'Bearer test').send({ productIds: body.productIds, couponCode }).expect(400);
    expect(orders.create).not.toHaveBeenCalled(); expect(cart.quote).not.toHaveBeenCalled();
  });
  it('rejects couponCode in query parameters instead of ignoring it', async () => {
    await request(app.getHttpServer()).post('/api/orders?couponCode=').set('Authorization', 'Bearer test').send(body).expect(400);
    await request(app.getHttpServer()).post('/api/cart/quote?couponCode=MAMI50').set('Authorization', 'Bearer test').send({ productIds: body.productIds }).expect(400);
    expect(orders.create).not.toHaveBeenCalled(); expect(cart.quote).not.toHaveBeenCalled();
  });
  it.each(['total', 'discountAmount', 'voucherCode', 'sellerId'])('rejects client-authoritative field %s', async field => {
    await request(app.getHttpServer()).post('/api/orders').set('Authorization', 'Bearer test').send({ ...body, [field]: 1 }).expect(400);
    expect(orders.create).not.toHaveBeenCalled();
  });
  it('accepts coupon-free DTOs and derives buyer identity from authentication', async () => {
    await request(app.getHttpServer()).post('/api/orders').set('Authorization', 'Bearer test').send(body).expect(201);
    await request(app.getHttpServer()).post('/api/cart/quote').set('Authorization', 'Bearer test').send({ productIds: body.productIds }).expect(200);
    expect(orders.create).toHaveBeenCalledWith('buyer', body); expect(cart.quote).toHaveBeenCalledWith('buyer', body.productIds);
  });
});
