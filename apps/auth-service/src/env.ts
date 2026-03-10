import { getEnv, getEnvInt } from '@config/env';

process.env.PORT ??= '4001';
process.env.JWT_ACCESS_TTL ??= '15m';
process.env.JWT_REFRESH_TTL ??= '7d';

export const authServiceEnv = {
  port: getEnvInt('PORT'),
  databaseUrl: getEnv('DATABASE_URL'),
  jwtAccessSecret: getEnv('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: getEnv('JWT_REFRESH_SECRET'),
  jwtAccessTtl: getEnv('JWT_ACCESS_TTL'),
  jwtRefreshTtl: getEnv('JWT_REFRESH_TTL'),
};
