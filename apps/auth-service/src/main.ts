import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { authServiceEnv } from './env';

const bootstrap = async (): Promise<void> => {
  const app = await NestFactory.create(AppModule);

  await app.listen(authServiceEnv.port, '0.0.0.0');
};

void bootstrap();
