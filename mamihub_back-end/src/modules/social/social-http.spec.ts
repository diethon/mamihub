import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { NotFoundException, ServiceUnavailableException, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtAuthGuard, RolesGuard, type SessionVerifier } from '../../common/auth.js';
import { configureApp } from '../../configure-app.js';
import { PrismaService } from '../../database/prisma.service.js';
import { VietnamLocationsService } from '../locations/vietnam-locations.service.js';
import { ListingsService } from '../listings/listings.service.js';
import { ListingsController, OwnListingsController } from '../listings/listings.controller.js';
import { SocialController } from './social.controller.js';
import { FrontendShellService } from './frontend-shell.service.js';

const shell = '<!doctype html><html lang="vi"><head><title>MamiHub</title><script type="module" src="/assets/index-test.js"></script></head><body><div id="root"></div></body></html>';
const product = { slug: 'xe-day', name: 'Xe đẩy cho bé', description: 'Xe còn tốt và sạch sẽ.', conditionDescription: 'Còn tốt', price: 350000, listingType: 'SALE', images: ['https://res.cloudinary.com/test/image/upload/v123/product.jpg'], imageAlt: 'Xe đẩy' };

describe('public product HTML response', () => {
  let app: INestApplication;
  const listings = { get: vi.fn() };
  const frontend = { load: vi.fn() };
  const verifier = { verify: vi.fn() };
  beforeAll(async () => {
    Reflect.defineMetadata('design:paramtypes', [ListingsService, FrontendShellService, ConfigService], SocialController);
    Reflect.defineMetadata('design:paramtypes', [ListingsService], ListingsController);
    Reflect.defineMetadata('design:paramtypes', [ListingsService], OwnListingsController);
    const module = await Test.createTestingModule({ controllers: [SocialController, ListingsController, OwnListingsController], providers: [
      { provide: ListingsService, useValue: listings }, { provide: FrontendShellService, useValue: frontend },
      { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'https://app.example.test' }) },
    ] }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalGuards(new JwtAuthGuard(new Reflector(), verifier as unknown as SessionVerifier), new RolesGuard(new Reflector()));
    configureApp(app); await app.init();
  });
  beforeEach(() => { vi.clearAllMocks(); listings.get.mockResolvedValue(product); frontend.load.mockResolvedValue(shell); });
  afterAll(async () => app?.close());

  it.each(['facebookexternalhit/1.1', 'Facebot', 'meta-externalagent/1.1', 'meta-externalfetcher/1.1', 'ZaloPC', 'Zalo', 'Mozilla/5.0'])('serves HTML with metadata to %s without login or JavaScript', async agent => {
    const response = await request(app.getHttpServer()).get('/api/social/products/id?fbclid=tracking&price=1&title=forged').set('User-Agent', agent).set('Host', 'evil.test').set('X-Forwarded-Host', 'evil.test').expect(200).expect('Content-Type', /text\/html/).expect('Cache-Control', 'no-store');
    expect(response.text).toContain('content="Xe đẩy cho bé · 350.000 ₫ | MamiHub"');
    expect(response.text).toContain('content="https://app.example.test/products/xe-day"');
    expect(response.text).toContain('350.000 ₫');
    expect(response.text).not.toMatch(/evil\.test|fbclid|forged/);
    expect(response.text).toContain('/assets/index-test.js');
    expect(response.headers['content-security-policy']).toBeUndefined();
    expect(response.headers['cross-origin-opener-policy']).toBeUndefined();
    expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(listings.get).toHaveBeenCalledExactlyOnceWith('id');
    expect(verifier.verify).not.toHaveBeenCalled();
  });

  it('supports HEAD scraping without a response body', async () => {
    const response = await request(app.getHttpServer()).head('/api/social/products/id').expect(200).expect('Content-Type', /text\/html/);
    expect(response.text).toBeUndefined();
    expect(listings.get).toHaveBeenCalledWith('id');
  });

  it('renders independent products and a missing-image fallback on consecutive HTTP requests', async () => {
    const first = await request(app.getHttpServer()).get('/api/social/products/first').expect(200);
    listings.get.mockResolvedValueOnce({ ...product, slug: 'ghe-an', name: 'Ghế ăn dặm', price: 450000, conditionDescription: 'Mới 100%', images: ['/assets/catalog/chair.jpg'] });
    const second = await request(app.getHttpServer()).get('/api/social/products/second').expect(200);
    expect(second.text).toContain('Ghế ăn dặm · 450.000 ₫');
    expect(second.text).toContain('Tình trạng: Mới 100%');
    expect(second.text).toContain('content="https://app.example.test/assets/catalog/chair.jpg"');
    expect(second.text).not.toContain(product.name);
    expect(first.text).not.toContain('Ghế ăn dặm');
    listings.get.mockResolvedValueOnce({ ...product, images: [] });
    const missingImage = await request(app.getHttpServer()).get('/api/social/products/no-image').expect(200);
    expect(missingImage.text).toContain('property="og:image" content="https://app.example.test/assets/images/Tho.png"');
  });

  it('leaves the JSON product API and protected own-listing API behavior intact', async () => {
    const response = await request(app.getHttpServer()).get('/api/products/id').expect(200).expect('Content-Type', /application\/json/);
    expect(response.body).toEqual(product);
    await request(app.getHttpServer()).get('/api/users/me/products').expect(401);
    expect(frontend.load).not.toHaveBeenCalled();
  });

  it('returns a generic HTML 404/noindex for missing or non-public products without loading the shell', async () => {
    listings.get.mockRejectedValue(new NotFoundException('Listing not found'));
    const response = await request(app.getHttpServer()).get('/api/social/products/hidden').expect(404).expect('Content-Type', /text\/html/).expect('Cache-Control', 'no-store');
    expect(response.text).toContain('noindex, nofollow');
    expect(response.text).not.toContain('og:image');
    expect(response.text).not.toContain(product.name);
    expect(frontend.load).not.toHaveBeenCalled();
  });

  it('returns retryable HTML 503 without exposing infrastructure errors when the deployed shell is unavailable', async () => {
    frontend.load.mockRejectedValue(new ServiceUnavailableException('private template URL'));
    const response = await request(app.getHttpServer()).get('/api/social/products/id').expect(503).expect('Retry-After', '30').expect('Cache-Control', 'no-store');
    expect(response.text).toContain('noindex');
    expect(response.text).not.toMatch(/private|og:image/);
  });

  it('returns retryable HTML without leaking database errors or loading the shell', async () => {
    listings.get.mockRejectedValue(new Error('postgresql://private:password@database/query'));
    const response = await request(app.getHttpServer()).get('/api/social/products/id').expect(503).expect('Content-Type', /text\/html/).expect('Retry-After', '30');
    expect(response.text).not.toMatch(/private|password|database|postgresql|og:image/);
    expect(frontend.load).not.toHaveBeenCalled();
  });
});

describe('social previews reuse public product visibility', () => {
  it('passes ID/slug and the existing moderation, seller/category and deletion conditions to Prisma', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const service = new ListingsService({ listing: { findFirst } } as unknown as PrismaService, {} as VietnamLocationsService);
    await expect(service.get('id-or-slug')).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledWith({ where: {
      status: { in: ['ACTIVE', 'RESERVED', 'SOLD'] }, deletedAt: null, isPlanLocked: false, category: { hidden: false }, seller: { suspendedAt: null }, OR: [{ id: 'id-or-slug' }, { slug: 'id-or-slug' }],
    }, include: { images: true, seller: true } });
  });
});
