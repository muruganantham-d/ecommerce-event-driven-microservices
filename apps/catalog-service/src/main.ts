import 'reflect-metadata';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createLogger } from '@logger/logger';

import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/http-exception.filter';
import { LoggingInterceptor } from './common/logging.interceptor';
import { RequestIdMiddleware } from './common/request-id.middleware';
import { ResponseInterceptor } from './common/response.interceptor';
import { catalogServiceEnv } from './env';

const bootstrap = async (): Promise<void> => {
  const app = await NestFactory.create(AppModule);
  const logger = createLogger('catalog-service');

  app.use(RequestIdMiddleware);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(
    new LoggingInterceptor(logger),
    new ResponseInterceptor(),
  );
  app.useGlobalFilters(new GlobalExceptionFilter(logger));

  await app.listen(catalogServiceEnv.port, '0.0.0.0');
};

void bootstrap();
