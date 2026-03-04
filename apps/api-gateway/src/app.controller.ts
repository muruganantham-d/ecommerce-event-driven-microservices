import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';

import { apiGatewayEnv } from './env';

type HealthResponse = {
  service: string;
  status: 'ok';
  time: string;
};

@Controller()
export class AppController {
  @Get('health')
  getHealth(): HealthResponse {
    return {
      service: 'api-gateway',
      status: 'ok',
      time: new Date().toISOString(),
    };
  }

  @Get('auth-health')
  async getAuthHealth(): Promise<HealthResponse> {
    try {
      const response = await fetch(`${apiGatewayEnv.authServiceUrl}/health`, {
        signal: AbortSignal.timeout(2000),
      });

      if (!response.ok) {
        throw new Error(`Auth service responded with status ${response.status}.`);
      }

      return (await response.json()) as HealthResponse;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Auth service is unavailable.';

      throw new ServiceUnavailableException({
        service: 'api-gateway',
        status: 'error',
        message,
      });
    }
  }
}
