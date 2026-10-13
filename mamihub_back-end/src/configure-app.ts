import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import type { Express, Request, Response, NextFunction } from 'express';
import { ApiExceptionFilter } from './common/exception.filter.js';

/** Shared by production bootstrap and HTTP integration tests. */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  // Direct connections by default; the VPS stack exposes only its single proxy.
  const server: Express = app.getHttpAdapter().getInstance();
  server.set('trust proxy', config.get<number>('TRUST_PROXY_HOPS') ?? 0);
  // Set before guards/filters too, so private order failures cannot be cached.
  server.use(['/api/orders', '/api/seller/orders', '/api/admin/orders'], (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store'); next();
  });
  app.use(helmet());
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableCors({
    origin: new URL(config.getOrThrow<string>('FRONTEND_URL')).origin,
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  }));
  app.enableShutdownHooks();
}
