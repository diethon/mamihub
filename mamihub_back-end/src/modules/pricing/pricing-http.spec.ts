import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtAuthGuard, type SessionVerifier } from '../../common/auth.js';
import { configureApp } from '../../configure-app.js';
import { PricingController } from './pricing.controller.js';
import { PricingSuggestionDto } from './pricing.dto.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import type { PricingStage } from './pricing.types.js';

describe('pricing HTTP contract and authentication (no external calls)', () => {
  let app: INestApplication;
  const suggest = vi.fn().mockResolvedValue({ status: 'INSUFFICIENT_DATA', sellerPrice: 100000, confidence: 'LOW', similarListingCount: 0, source: 'BASELINE', reasons: [] });
  const payload = { listingType: 'SALE', name: 'Ghế ăn cho bé', categoryId: 'chairs', condition: 'GOOD', sellerPrice: 100000 };
  beforeAll(async () => {
    // Vitest's esbuild does not emit decorator design types; production tsc does.
    Reflect.defineMetadata('design:paramtypes', [PricingSuggestionDto], PricingController.prototype, 'suggest');
    const module = await Test.createTestingModule({ controllers: [PricingController], providers: [
      { provide: PricingSuggestionService, useValue: { suggest } },
      { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'http://localhost:5173' }) },
    ] }).compile();
    app = module.createNestApplication({ logger: false });
    const verifier = { verify: vi.fn().mockResolvedValue({ id: 'authenticated-user', role: 'USER' }) };
    app.useGlobalGuards(new JwtAuthGuard(new Reflector(), verifier as unknown as SessionVerifier));
    configureApp(app);
    await app.init();
  });
  afterAll(async () => { await app?.close(); });
  beforeEach(() => suggest.mockClear());
  it('requires Bearer authentication', async () => {
    await request(app.getHttpServer()).post('/api/products/pricing-suggestion').send(payload).expect(401);
    expect(suggest).not.toHaveBeenCalled();
  });
  it('returns 200 for authenticated USER without modifying a listing', async () => {
    const response = await request(app.getHttpServer()).post('/api/products/pricing-suggestion').set('Authorization', 'Bearer test-session').send(payload).expect(200);
    expect(response.body.status).toBe('INSUFFICIENT_DATA');
    expect(suggest).toHaveBeenCalledWith(expect.objectContaining(payload));
  });
  it('accepts an explicit boolean refresh flag and rejects string coercion', async () => {
    await request(app.getHttpServer()).post('/api/products/pricing-suggestion').set('Authorization', 'Bearer test-session')
      .send({ ...payload, refreshMarket: true }).expect(200);
    expect(suggest).toHaveBeenCalledWith(expect.objectContaining({ refreshMarket: true }));
    await request(app.getHttpServer()).post('/api/products/pricing-suggestion').set('Authorization', 'Bearer test-session')
      .send({ ...payload, refreshMarket: 'true' }).expect(400);
  });
  it('optionally streams actual pricing progress and a final result through the same authenticated endpoint', async () => {
    suggest.mockImplementationOnce(async (_dto: PricingSuggestionDto, onStage?: (stage: PricingStage) => void) => {
      onStage?.('MARKET_SEARCH');
      await Promise.resolve();
      onStage?.('ANALYSIS');
      return { status: 'INSUFFICIENT_DATA', sellerPrice: 100000, confidence: 'LOW', similarListingCount: 0, source: 'BASELINE', reasons: [] };
    });
    const result = await request(app.getHttpServer()).post('/api/products/pricing-suggestion').set('Authorization', 'Bearer test-session').set('Accept', 'application/x-ndjson').send(payload).expect(200);
    expect(result.headers['content-type']).toContain('application/x-ndjson');
    const events: unknown[] = result.text.trim().split('\n').map((line: string) => JSON.parse(line));
    expect(events).toEqual([{ type: 'progress', stage: 'MARKET_SEARCH' }, { type: 'progress', stage: 'ANALYSIS' }, { type: 'result', result: expect.objectContaining({ status: 'INSUFFICIENT_DATA' }) }]);
  });
  it('sanitizes failures after stream headers without exposing upstream details', async () => {
    suggest.mockImplementationOnce(async (_dto: PricingSuggestionDto, onStage?: (stage: PricingStage) => void) => {
      onStage?.('MARKET_SEARCH');
      await Promise.resolve();
      throw new Error('private upstream secret');
    });
    const result = await request(app.getHttpServer()).post('/api/products/pricing-suggestion').set('Authorization', 'Bearer test-session').set('Accept', 'application/x-ndjson').send(payload).expect(200);
    expect(result.text).toContain('"type":"error"');
    expect(result.text).not.toContain('private upstream secret');
  });
  it.each([
    { ...payload, listingType: 'FREE_EXCHANGE' }, { ...payload, sellerPrice: '430.000đ' }, { ...payload, sellerPrice: -1 },
    { ...payload, condition: 'INVALID' }, { ...payload, userId: 'attacker' }, { ...payload, images: ['private'] },
    { ...payload, usageDuration: '36 months' }, { ...payload, originalPrice: 1000000001 },
  ])('rejects invalid fields/identities before pricing analysis', async invalid => {
    await request(app.getHttpServer()).post('/api/products/pricing-suggestion').set('Authorization', 'Bearer test-session').send(invalid).expect(400);
    expect(suggest).not.toHaveBeenCalled();
  });
});
