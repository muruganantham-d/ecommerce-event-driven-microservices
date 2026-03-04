export type HealthResponse = {
  service: string;
  status: string;
  time: string;
};

const DEFAULT_API_URL = 'http://localhost:4000/api';

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? DEFAULT_API_URL).replace(/\/$/, '');

const getJson = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${apiBaseUrl}${path}`);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}.`);
  }

  return (await response.json()) as T;
};

export const fetchApiGatewayHealth = async (): Promise<HealthResponse> =>
  getJson<HealthResponse>('/health');

export const fetchAuthServiceHealth = async (): Promise<HealthResponse> =>
  getJson<HealthResponse>('/auth-health');
