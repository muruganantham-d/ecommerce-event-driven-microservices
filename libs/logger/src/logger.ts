// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type LogMeta = Record<string, any>;

type LogLevel = 'info' | 'warn' | 'error';

type LoggerMethod = (msg: string, requestId?: string, meta?: LogMeta) => void;

type ServiceLogger = {
  info: LoggerMethod;
  warn: LoggerMethod;
  error: LoggerMethod;
};

const writeLog = (
  level: LogLevel,
  service: string,
  msg: string,
  requestId?: string,
  meta?: LogMeta,
): void => {
  const payload = {
    level,
    time: new Date().toISOString(),
    service,
    msg,
    ...(requestId ? { requestId } : {}),
    ...(meta ?? {}),
  };

  const serialized = JSON.stringify(payload);

  if (level === 'error') {
    console.error(serialized);
    return;
  }

  console.log(serialized);
};

export const createLogger = (serviceName: string): ServiceLogger => {
  return {
    info(msg: string, requestId?: string, meta?: LogMeta): void {
      writeLog('info', serviceName, msg, requestId, meta);
    },
    warn(msg: string, requestId?: string, meta?: LogMeta): void {
      writeLog('warn', serviceName, msg, requestId, meta);
    },
    error(msg: string, requestId?: string, meta?: LogMeta): void {
      writeLog('error', serviceName, msg, requestId, meta);
    },
  };
};
