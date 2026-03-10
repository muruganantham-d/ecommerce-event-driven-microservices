import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Patch,
  Post,
  Req,
  ServiceUnavailableException,
} from '@nestjs/common';

import { REQUEST_ID_HEADER } from './common/request-id.middleware';
import { apiGatewayEnv } from './env';

type GatewayRequest = {
  requestId?: string;
  headers: Record<string, string | string[] | undefined>;
};

type HealthResponse = {
  service: string;
  status: 'ok';
  time: string;
};

type AuthUser = {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
};

type AuthTokensResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

type LogoutResponse = {
  loggedOut: true;
};

type ProductResponse = {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  brand?: string;
  tags: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type DeleteProductResponse = {
  deleted: true;
  productId: string;
};

type RegisterPayload = {
  email: string;
  password: string;
};

type LoginPayload = RegisterPayload;

type RefreshPayload = {
  refreshToken: string;
};

type LogoutPayload = RefreshPayload;

type CreateProductPayload = {
  name: string;
  price: number;
  description?: string;
  currency?: string;
  brand?: string;
  tags?: string[];
  isActive?: boolean;
};

type UpdateProductPayload = Partial<CreateProductPayload>;

type DownstreamSuccess<T> = {
  success: true;
  data: T;
  requestId?: string;
};

type DownstreamError = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const readHeaderValue = (
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined => {
  const headerValue = headers[name];

  if (Array.isArray(headerValue)) {
    return headerValue[0];
  }

  return headerValue;
};

const isDownstreamSuccess = <T>(
  value: unknown,
): value is DownstreamSuccess<T> => {
  return isRecord(value) && value.success === true && 'data' in value;
};

const isDownstreamError = (value: unknown): value is DownstreamError => {
  if (!isRecord(value) || value.success !== false || !('error' in value)) {
    return false;
  }

  const error = value.error;

  if (!isRecord(error)) {
    return false;
  }

  return typeof error.code === 'string' && typeof error.message === 'string';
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
  getAuthHealth(@Req() request: GatewayRequest): Promise<HealthResponse> {
    return this.proxyToAuth<HealthResponse>(request, {
      method: 'GET',
      path: '/health',
    });
  }

  @Post('auth/register')
  register(
    @Req() request: GatewayRequest,
    @Body() body: RegisterPayload,
  ): Promise<AuthTokensResponse> {
    return this.proxyToAuth<AuthTokensResponse>(request, {
      method: 'POST',
      path: '/auth/register',
      body,
    });
  }

  @Post('auth/login')
  login(
    @Req() request: GatewayRequest,
    @Body() body: LoginPayload,
  ): Promise<AuthTokensResponse> {
    return this.proxyToAuth<AuthTokensResponse>(request, {
      method: 'POST',
      path: '/auth/login',
      body,
    });
  }

  @Post('auth/refresh')
  refresh(
    @Req() request: GatewayRequest,
    @Body() body: RefreshPayload,
  ): Promise<AuthTokensResponse> {
    return this.proxyToAuth<AuthTokensResponse>(request, {
      method: 'POST',
      path: '/auth/refresh',
      body,
    });
  }

  @Post('auth/logout')
  logout(
    @Req() request: GatewayRequest,
    @Body() body: LogoutPayload,
  ): Promise<LogoutResponse> {
    return this.proxyToAuth<LogoutResponse>(request, {
      method: 'POST',
      path: '/auth/logout',
      body,
    });
  }

  @Get('me')
  me(@Req() request: GatewayRequest): Promise<AuthUser> {
    return this.proxyToAuth<AuthUser>(request, {
      method: 'GET',
      path: '/me',
      forwardAuthorization: true,
    });
  }

  @Get('products')
  listProducts(@Req() request: GatewayRequest): Promise<ProductResponse[]> {
    return this.proxyToCatalog<ProductResponse[]>(request, {
      method: 'GET',
      path: '/products',
      forwardAuthorization: true,
    });
  }

  @Get('products/:id')
  getProduct(
    @Req() request: GatewayRequest,
    @Param('id') id: string,
  ): Promise<ProductResponse> {
    return this.proxyToCatalog<ProductResponse>(request, {
      method: 'GET',
      path: `/products/${id}`,
      forwardAuthorization: true,
    });
  }

  @Post('products')
  createProduct(
    @Req() request: GatewayRequest,
    @Body() body: CreateProductPayload,
  ): Promise<ProductResponse> {
    return this.proxyToCatalog<ProductResponse>(request, {
      method: 'POST',
      path: '/products',
      body,
      forwardAuthorization: true,
    });
  }

  @Patch('products/:id')
  updateProduct(
    @Req() request: GatewayRequest,
    @Param('id') id: string,
    @Body() body: UpdateProductPayload,
  ): Promise<ProductResponse> {
    return this.proxyToCatalog<ProductResponse>(request, {
      method: 'PATCH',
      path: `/products/${id}`,
      body,
      forwardAuthorization: true,
    });
  }

  @Delete('products/:id')
  deleteProduct(
    @Req() request: GatewayRequest,
    @Param('id') id: string,
  ): Promise<DeleteProductResponse> {
    return this.proxyToCatalog<DeleteProductResponse>(request, {
      method: 'DELETE',
      path: `/products/${id}`,
      forwardAuthorization: true,
    });
  }

  private proxyToAuth<T>(
    request: GatewayRequest,
    options: ProxyOptions,
  ): Promise<T> {
    return this.proxyToService<T>(request, apiGatewayEnv.authServiceUrl, options);
  }

  private proxyToCatalog<T>(
    request: GatewayRequest,
    options: ProxyOptions,
  ): Promise<T> {
    return this.proxyToService<T>(request, apiGatewayEnv.catalogServiceUrl, options);
  }

  private async proxyToService<T>(
    request: GatewayRequest,
    serviceUrl: string,
    options: ProxyOptions,
  ): Promise<T> {
    const headers: Record<string, string> = {};

    if (request.requestId) {
      headers[REQUEST_ID_HEADER] = request.requestId;
    }

    if (options.forwardAuthorization) {
      const authorizationHeader = readHeaderValue(
        request.headers,
        'authorization',
      );

      if (
        typeof authorizationHeader === 'string' &&
        authorizationHeader.trim() !== ''
      ) {
        headers.authorization = authorizationHeader;
      }
    }

    if (options.body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    let response: Response;

    try {
      response = await fetch(`${serviceUrl}${options.path}`, {
        method: options.method,
        signal: AbortSignal.timeout(2500),
        headers,
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : `Unable to reach downstream service at ${serviceUrl}.`;

      throw new ServiceUnavailableException({
        service: 'api-gateway',
        status: 'error',
        message,
      });
    }

    const payload = await this.tryParseJson(response);

    if (!response.ok) {
      if (isDownstreamError(payload)) {
        throw new HttpException(
          {
            message: payload.error.message,
            ...(payload.error.details !== undefined
              ? { details: payload.error.details }
              : {}),
          },
          response.status,
        );
      }

      throw new HttpException(
        {
          message: `Downstream service responded with status ${response.status}.`,
        },
        response.status,
      );
    }

    if (isDownstreamSuccess<T>(payload)) {
      return payload.data;
    }

    throw new ServiceUnavailableException({
      service: 'api-gateway',
      status: 'error',
      message: 'Downstream service returned an unexpected response shape.',
    });
  }

  private async tryParseJson(response: Response): Promise<unknown> {
    const contentType = response.headers.get('content-type') ?? '';

    if (!contentType.includes('application/json')) {
      return undefined;
    }

    try {
      return (await response.json()) as unknown;
    } catch {
      return undefined;
    }
  }
}

type ProxyOptions = {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
  forwardAuthorization?: boolean;
};
