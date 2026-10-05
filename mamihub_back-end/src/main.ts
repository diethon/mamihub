import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { completeOpenApi } from './common/openapi.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const document = SwaggerModule.createDocument(app, new DocumentBuilder()
    .setTitle('Mamihub API').setDescription('Mamihub marketplace REST API')
    .setVersion('1.0').addBearerAuth().build());
  SwaggerModule.setup('api/docs', app, completeOpenApi(document));
  await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'));
}
await bootstrap();
