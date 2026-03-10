import { Controller, Get } from '@nestjs/common';

type HealthResponse = {
  service: string;
  status: 'ok';
  time: string;
};

@Controller()
export class HealthController {
  @Get('health')
  getHealth(): HealthResponse {
    return {
      service: 'catalog-service',
      status: 'ok',
      time: new Date().toISOString(),
    };
  }
}
