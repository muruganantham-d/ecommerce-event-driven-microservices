export const getEnv = (name: string): string => {
  const value = process.env[name];

  if (typeof value !== 'string') {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  if (value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

export const getEnvInt = (name: string): number => {
  const value = getEnv(name);
  const parsed = Number.parseInt(value, 10);

  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be an integer. Received: ${value}`);
  }

  return parsed;
};
