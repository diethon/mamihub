import 'reflect-metadata';
import { Controller, Get, Req } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { Request } from 'express';
import request from 'supertest';
import { configureApp } from './configure-app.js';

@Controller('probe')
class ProxyProbeController {
  @Get() probe(@Req() req: Request) { return { ip: req.ip }; }
}

describe('production reverse proxy client IP', () => {
  let app: INestApplication;
  afterEach(async () => { await app?.close(); });
  async function start(hops?: number) {
    const module = await Test.createTestingModule({ controllers: [ProxyProbeController], providers: [
      { provide: ConfigService, useValue: new ConfigService({ FRONTEND_URL: 'https://mamihub.example.com', ...(hops === undefined ? {} : { TRUST_PROXY_HOPS: hops }) }) },
    ] }).compile();
    app = module.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  }
  it('ignores forwarded IP headers by default on direct connections', async () => {
    await start();
    const response = await request(app.getHttpServer()).get('/api/probe').set('X-Forwarded-For', '198.51.100.7').expect(200);
    expect(response.body.ip).not.toBe('198.51.100.7');
  });
  it('uses the rightmost client IP through the one private VPS proxy, not earlier forged headers', async () => {
    await start(1);
    const response = await request(app.getHttpServer()).get('/api/probe').set('X-Forwarded-For', '203.0.113.9, 198.51.100.7').expect(200);
    expect(response.body.ip).toBe('198.51.100.7');
    expect(response.headers['access-control-allow-origin']).toBe('https://mamihub.example.com');
  });
});
