import {
  type CallHandler,
  type ExecutionContext,
  HttpException,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { LogMeta } from '@logger/logger';
import { tap, type Observable } from 'rxjs';

type Logger = {
  info: (msg: string, requestId?: string, meta?: LogMeta) => void;
  warn: (msg: string, requestId?: string, meta?: LogMeta) => void;
  error: (msg: string, requestId?: string, meta?: LogMeta) => void;
};

type RequestWithId = {
  requestId?: string;
  method: string;
  url: string;
  originalUrl?: string;
};

type ResponseWithStatus = {
  statusCode: number;
};

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: Logger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<RequestWithId>();
    const response = httpContext.getResponse<ResponseWithStatus>();
    const requestId = request.requestId;
    const method = request.method;
    const path = request.originalUrl ?? request.url;
    const startedAt = Date.now();

    this.logger.info('request.start', requestId, {
      method,
      path,
    });

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.info('request.end', requestId, {
            method,
            path,
            statusCode: response.statusCode,
            durationMs: Date.now() - startedAt,
          });
        },
        error: (error: unknown) => {
          const statusCode =
            error instanceof HttpException ? error.getStatus() : 500;

          this.logger.error('request.end', requestId, {
            method,
            path,
            statusCode,
            durationMs: Date.now() - startedAt,
          });
        },
      }),
    );
  }
}
