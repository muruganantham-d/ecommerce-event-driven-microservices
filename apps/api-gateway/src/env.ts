import { getEnv, getEnvInt } from '@config/env';

process.env.PORT ??= '4000';
process.env.AUTH_SERVICE_URL ??= 'http://localhost:4001';

export const apiGatewayEnv = {
  port: getEnvInt('PORT'),
  authServiceUrl: getEnv('AUTH_SERVICE_URL').replace(/\/$/, ''),
};
