import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { JwtAuthGuard, RolesGuard, type SessionVerifier } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { configureApp } from '../../configure-app.js';
import { AdminFeedbackController, FeedbackController } from './feedback.controller.js';
import { SubmitFeedbackDto } from './feedback.dto.js';
import { FeedbackService } from './feedback.service.js';

async function createApp(throttle = false) {
  Reflect.defineMetadata('design:paramtypes', [FeedbackService], FeedbackController);
  Reflect.defineMetadata('design:paramtypes', [FeedbackService], AdminFeedbackController);
  Reflect.defineMetadata('design:paramtypes', [SubmitFeedbackDto], FeedbackController.prototype, 'submitFeedback');
  Reflect.defineMetadata('design:paramtypes', [PaginationDto], AdminFeedbackController.prototype, 'list');
  const service = {
    submit: vi.fn().mockResolvedValue({ success: true, id: 'feedback-id' }),
    list: vi.fn().mockResolvedValue({ items: [{ email: 'private@example.test', feedback: 'Private feedback' }], total: 1, page: 1, limit: 20 }),
  };
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }])],
    controllers: [FeedbackController, AdminFeedbackController],
    providers: [ThrottlerGuard, { provide: FeedbackService, useValue: service }, { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'https://app.mamihub.shop' }) }],
  }).compile();
  const app = module.createNestApplication({ logger: false });
  const verifier = { verify: vi.fn(async (token: string) => ({ id: 'actor', role: token === 'admin' ? 'ADMIN' : 'USER' })) };
  if (throttle) app.useGlobalGuards(module.get(ThrottlerGuard));
  app.useGlobalGuards(new JwtAuthGuard(new Reflector(), verifier as unknown as SessionVerifier), new RolesGuard(new Reflector()));
  configureApp(app);
  await app.init();
  return { app, service };
}

describe('feedback privacy and HTTP contract', () => {
  it('accepts public feedback, trims inputs and rejects invalid or forged fields', async () => {
    const { app, service } = await createApp();
    try {
      const valid = { email: 'qa@example.test', feedback: '  Nội dung góp ý hợp lệ  ', rating: 5 };
      const result = await request(app.getHttpServer()).post('/api/feedback').send(valid).expect(201);
      expect(result.body.success).toBe(true);
      expect(result.headers['cache-control']).toBe('no-store');
      expect(service.submit).toHaveBeenCalledWith(expect.objectContaining({ feedback: 'Nội dung góp ý hợp lệ' }));
      for (const body of [{ ...valid, feedback: '     ' }, { ...valid, feedback: 'a'.repeat(3001) }, { ...valid, rating: 6 }, { ...valid, rating: 1.5 }, { ...valid, email: 'invalid' }, { ...valid, userId: 'forged-admin' }]) {
        await request(app.getHttpServer()).post('/api/feedback').send(body).expect(400);
      }
      expect(service.submit).toHaveBeenCalledTimes(1);
    } finally { await app.close(); }
  });

  it('never exposes feedback to anonymous or normal users; only admin can page through it', async () => {
    const { app, service } = await createApp();
    try {
      await request(app.getHttpServer()).get('/api/feedback/latest').expect(404);
      await request(app.getHttpServer()).get('/api/admin/feedback').expect(401);
      await request(app.getHttpServer()).get('/api/admin/feedback').set('Authorization', 'Bearer user').expect(403);
      expect(service.list).not.toHaveBeenCalled();
      const result = await request(app.getHttpServer()).get('/api/admin/feedback?page=2&limit=20').set('Authorization', 'Bearer admin').expect(200);
      expect(result.headers['cache-control']).toBe('no-store');
      expect(service.list).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ page: 2, limit: 20 }));
      for (const query of ['page=0', 'limit=0', 'limit=101', 'page=abc']) {
        await request(app.getHttpServer()).get(`/api/admin/feedback?${query}`).set('Authorization', 'Bearer admin').expect(400);
      }
    } finally { await app.close(); }
  });

  it('rate limits public submissions before saving a sixth feedback in one minute', async () => {
    const { app, service } = await createApp(true);
    try {
      const body = { email: 'qa@example.test', feedback: 'Góp ý kiểm tra giới hạn gửi.' };
      for (let n = 0; n < 5; n++) await request(app.getHttpServer()).post('/api/feedback').send(body).expect(201);
      await request(app.getHttpServer()).post('/api/feedback').send(body).expect(429);
      expect(service.submit).toHaveBeenCalledTimes(5);
    } finally { await app.close(); }
  });
});
