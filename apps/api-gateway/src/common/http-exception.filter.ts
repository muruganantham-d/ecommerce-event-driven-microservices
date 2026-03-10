import {
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
} from '@nestjs/common';
import type { LogMeta } from '@logger/logger';

type Logger = {
  info: (msg: string, requestId?: string, meta?: LogMeta) => void;
  warn: (msg: string, requestId?: string, meta?: LogMeta) => void;
  error: (msg: string, requestId?: string, meta?: LogMeta) => void;
};

type ParsedHttpException = {
  message: string;
  details?: Record<string, unknown>;
};

type RequestWithId = {
  requestId?: string;
  method: string;
  url: string;
  originalUrl?: string;
};

type ResponseWithJson = {
  status: (statusCode: number) => ResponseWithJson;
  json: (body: unknown) => void;
};

const parseHttpExceptionResponse = (value: unknown): ParsedHttpException => {
  if (typeof value === 'string') {
    return { message: value };
  }

  if (typeof value !== 'object' || value === null) {
    return { message: 'Request failed' };
  }

  const response = { ...(value as Record<string, unknown>) };
  const rawMessage = response.message;
  let message = 'Request failed';

  if (typeof rawMessage === 'string' && rawMessage.trim() !== '') {
    message = rawMessage;
  } else if (Array.isArray(rawMessage) && rawMessage.length > 0) {
    message = rawMessage.join(', ');
  } else if (typeof response.error === 'string' && response.error.trim() !== '') {
    message = response.error;
  }

  delete response.stack;

  return {
    message,
    details: Object.keys(response).length > 0 ? response : undefined,
  };
};

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: Logger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithId>();
    const response = context.getResponse<ResponseWithJson>();
    const requestId = request.requestId;
    const method = request.method;
    const path = request.originalUrl ?? request.url;

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const { message, details } = parseHttpExceptionResponse(
        exception.getResponse(),
      );

      this.logger.warn('request.error', requestId, {
        method,
        path,
        statusCode,
        message,
      });

      response.status(statusCode).json({
        success: false,
        error: {
          code: `HTTP_${statusCode}`,
          message,
          ...(details ? { details } : {}),
        },
        requestId,
      });
      return;
    }

    this.logger.error('request.error', requestId, {
      method,
      path,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal Server Error',
      },
      requestId,
    });
  }
}
