const readEnvValue = (name: string): string | undefined => {
  const value = process.env[name];

  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

export const getEnv = (name: string): string => {
  const value = readEnvValue(name);

  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

export const getEnvOptional = (name: string, fallback?: string): string | undefined => {
  const value = readEnvValue(name);
  return value ?? fallback;
};

export const getEnvInt = (name: string, fallback?: number): number => {
  const fallbackValue = fallback !== undefined ? String(fallback) : undefined;
  const value = getEnvOptional(name, fallbackValue);

  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  const parsed = Number.parseInt(value, 10);

  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be an integer. Received: ${value}`);
  }

  return parsed;
};
