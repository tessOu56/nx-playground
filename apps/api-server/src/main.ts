import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { logger } from '@nx-playground/logger';
import { json, urlencoded } from 'express';

import { AppModule } from './app.module';
import { StructuredExceptionFilter } from './common/http/structured-exception.filter';
import { loadRootEnv } from './common/prisma/load-root-env';
import { assertPostgresUrl } from './common/prisma/postgres-url';

// Initialize logger for API Server
logger.setContext({
  app: 'api-server',
  environment: process.env.NODE_ENV || 'development',
});

async function bootstrap() {
  loadRootEnv();
  logger.info('API Server starting');
  assertPostgresUrl(process.env.DATABASE_URL);

  const app = await NestFactory.create(AppModule);
  app.useGlobalFilters(new StructuredExceptionFilter());
  app.use(json());
  app.use(urlencoded({ extended: true }));

  // Global prefix
  app.setGlobalPrefix('api');

  // CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',').map(origin => origin.trim()) || [
      'https://nx-event-portal.vercel.app',
      'http://localhost:3002',
      'http://localhost:3000',
      'http://localhost:3004',
    ],
    credentials: true,
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );

  // Swagger/OpenAPI
  const config = new DocumentBuilder()
    .setTitle('NX Playground API')
    .setDescription('Demo API for NX Playground')
    .setVersion('1.0')
    .addTag('health', 'Health')
    .addTag('events', 'Events management')
    .addTag('users', 'Users management')
    .addTag('forms', 'Forms management')
    .addTag('orders', 'Orders management')
    .addTag('sessions', 'Authentication')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Expose OpenAPI JSON endpoint
  app.getHttpAdapter().get('/api-json', (_req, res) => {
    res.json(document);
  });

  app.getHttpAdapter().get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'api-server', storage: 'postgres' });
  });

  app.getHttpAdapter().get('/', (_req, res) => {
    res.redirect('/api/docs');
  });

  const port = Number(process.env.PORT) || 3001;
  const host = process.env.HOST ?? '0.0.0.0';
  await app.listen(port, host);

  logger.info('API Server listening', {
    port,
    apiUrl: `http://localhost:${port}/api`,
    docsUrl: `http://localhost:${port}/api/docs`,
    openapiUrl: `http://localhost:${port}/api-json`,
  });

  console.log(`🚀 Application is running on: http://localhost:${port}/api`);
  console.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
  console.log(`📄 OpenAPI JSON: http://localhost:${port}/api-json`);
}

bootstrap().catch(error => {
  logger.fatal('API Server failed to start', error);
  process.exit(1);
});
