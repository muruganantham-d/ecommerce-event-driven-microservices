import { getEnv, getEnvInt } from '@config/env';

process.env.PORT ??= '4000';
process.env.AUTH_SERVICE_URL ??= 'http://localhost:4001';
process.env.CATALOG_SERVICE_URL ??= 'http://localhost:4002';

export const apiGatewayEnv = {
  port: getEnvInt('PORT'),
  authServiceUrl: getEnv('AUTH_SERVICE_URL').replace(/\/$/, ''),
  catalogServiceUrl: getEnv('CATALOG_SERVICE_URL').replace(/\/$/, ''),
};
