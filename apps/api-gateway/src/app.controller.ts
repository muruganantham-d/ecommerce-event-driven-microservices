import { Controller, Get, Req, ServiceUnavailableException } from '@nestjs/common';

import { REQUEST_ID_HEADER } from './common/request-id.middleware';
import { apiGatewayEnv } from './env';

type HealthResponse = {
  service: string;
  status: 'ok';
  time: string;
};

type RequestWithId = {
  requestId?: string;
};

type SuccessResponse<T> = {
  success: true;
  data: T;
  requestId?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isHealthResponse = (value: unknown): value is HealthResponse => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.service === 'string' &&
    value.status === 'ok' &&
    typeof value.time === 'string'
  );
};

const isSuccessHealthResponse = (value: unknown): value is SuccessResponse<HealthResponse> => {
  if (!isRecord(value) || value.success !== true || !('data' in value)) {
    return false;
  }

  return isHealthResponse(value.data);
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
  async getAuthHealth(@Req() request: RequestWithId): Promise<HealthResponse> {
    try {
      const requestId = request.requestId;
      const response = await fetch(`${apiGatewayEnv.authServiceUrl}/health`, {
        signal: AbortSignal.timeout(2000),
        headers: requestId ? { [REQUEST_ID_HEADER]: requestId } : undefined,
      });

      if (!response.ok) {
        throw new Error(`Auth service responded with status ${response.status}.`);
      }

      const payload = (await response.json()) as unknown;

      if (!isSuccessHealthResponse(payload)) {
        throw new Error('Auth service returned an unexpected response shape.');
      }

      return payload.data;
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
