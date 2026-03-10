export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
};

type ApiSuccessResponse<T> = {
  success: true;
  data: T;
  requestId?: string;
};

type ApiErrorResponse = {
  success: false;
  error: ApiError;
  requestId?: string;
};

type AuthUser = {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
};

type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

type LogoutResponse = {
  loggedOut: true;
};

type Credentials = {
  email: string;
  password: string;
};

type Product = {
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

type CreateProductInput = {
  name: string;
  price: number;
};

type UpdateProductInput = Partial<CreateProductInput>;

type DeleteProductResponse = {
  deleted: true;
  productId: string;
};

const DEFAULT_API_URL = 'http://localhost:4000/api';

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? DEFAULT_API_URL).replace(/\/$/, '');

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isApiErrorResponse = (value: unknown): value is ApiErrorResponse => {
  if (!isRecord(value) || value.success !== false || !('error' in value)) {
    return false;
  }

  const errorValue = value.error;

  if (!isRecord(errorValue)) {
    return false;
  }

  return (
    typeof errorValue.code === 'string' && typeof errorValue.message === 'string'
  );
};

const isApiSuccessResponse = <T>(
  value: unknown,
): value is ApiSuccessResponse<T> =>
  isRecord(value) && value.success === true && 'data' in value;

const parseJsonBody = async (response: Response): Promise<unknown> => {
  const contentType = response.headers.get('content-type') ?? '';

  if (!contentType.includes('application/json')) {
    return undefined;
  }

  try {
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
};

const requestApi = async <T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    accessToken?: string;
  } = {},
): Promise<T> => {
  const headers: Record<string, string> = {
    accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
  }

  if (options.accessToken) {
    headers.authorization = `Bearer ${options.accessToken}`;
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const payload = await parseJsonBody(response);

  if (!response.ok) {
    if (isApiErrorResponse(payload)) {
      throw new Error(payload.error.message);
    }

    throw new Error(`Request failed with status ${response.status}.`);
  }

  if (isApiSuccessResponse<T>(payload)) {
    return payload.data;
  }

  throw new Error('Unexpected response from API gateway.');
};

export const registerUser = async (input: Credentials): Promise<AuthTokens> =>
  requestApi<AuthTokens>('/auth/register', {
    method: 'POST',
    body: input,
  });

export const loginUser = async (input: Credentials): Promise<AuthTokens> =>
  requestApi<AuthTokens>('/auth/login', {
    method: 'POST',
    body: input,
  });

export const refreshSession = async (refreshToken: string): Promise<AuthTokens> =>
  requestApi<AuthTokens>('/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
  });

export const logoutSession = async (
  refreshToken: string,
): Promise<LogoutResponse> =>
  requestApi<LogoutResponse>('/auth/logout', {
    method: 'POST',
    body: { refreshToken },
  });

export const fetchCurrentUser = async (accessToken: string): Promise<AuthUser> =>
  requestApi<AuthUser>('/me', {
    method: 'GET',
    accessToken,
  });

export const fetchProducts = async (): Promise<Product[]> =>
  requestApi<Product[]>('/products', {
    method: 'GET',
  });

export const createProduct = async (
  input: CreateProductInput,
  accessToken: string,
): Promise<Product> =>
  requestApi<Product>('/products', {
    method: 'POST',
    body: input,
    accessToken,
  });

export const updateProduct = async (
  id: string,
  input: UpdateProductInput,
  accessToken: string,
): Promise<Product> =>
  requestApi<Product>(`/products/${id}`, {
    method: 'PATCH',
    body: input,
    accessToken,
  });

export const deleteProduct = async (
  id: string,
  accessToken: string,
): Promise<DeleteProductResponse> =>
  requestApi<DeleteProductResponse>(`/products/${id}`, {
    method: 'DELETE',
    accessToken,
  });

export type {
  AuthTokens,
  AuthUser,
  CreateProductInput,
  Credentials,
  Product,
  UpdateProductInput,
};
