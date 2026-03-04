import { getEnvInt } from '@config/env';

process.env.PORT ??= '4001';

export const authServiceEnv = {
  port: getEnvInt('PORT'),
};
