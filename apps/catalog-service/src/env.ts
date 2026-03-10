import { getEnv, getEnvInt } from '@config/env';

process.env.PORT ??= '4002';
process.env.MONGO_URL ??= 'mongodb://localhost:27017/catalog_db';
process.env.KAFKA_BROKERS ??= 'localhost:9092';
process.env.JWT_ACCESS_SECRET ??= 'change_me';

export const catalogServiceEnv = {
  port: getEnvInt('PORT'),
  mongoUrl: getEnv('MONGO_URL'),
  kafkaBrokers: getEnv('KAFKA_BROKERS')
    .split(',')
    .map((value) => value.trim())
    .filter((value) => value !== ''),
  jwtAccessSecret: getEnv('JWT_ACCESS_SECRET'),
};
