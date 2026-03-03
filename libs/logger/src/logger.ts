export type LogContext = Record<string, unknown>;

type LogLevel = 'info' | 'warn' | 'error';

const writeLog = (
  level: LogLevel,
  message: string,
  requestId?: string,
  context?: LogContext,
): void => {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...(requestId ? { requestId } : {}),
    ...(context ? { context } : {}),
  };

  const serialized = JSON.stringify(entry);

  if (level === 'error') {
    console.error(serialized);
    return;
  }

  if (level === 'warn') {
    console.warn(serialized);
    return;
  }

  console.info(serialized);
};

export const logger = {
  info(message: string, requestId?: string, context?: LogContext): void {
    writeLog('info', message, requestId, context);
  },
  warn(message: string, requestId?: string, context?: LogContext): void {
    writeLog('warn', message, requestId, context);
  },
  error(message: string, requestId?: string, context?: LogContext): void {
    writeLog('error', message, requestId, context);
  },
};
