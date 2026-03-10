import { randomUUID } from 'crypto';

export const REQUEST_ID_HEADER = 'x-request-id';

type RequestWithId = {
  headers: Record<string, string | string[] | undefined>;
  requestId?: string;
};

type ResponseWithHeaders = {
  setHeader: (name: string, value: string) => void;
};

type Next = () => void;

const readRequestIdHeader = (request: RequestWithId): string | undefined => {
  const rawHeader = request.headers[REQUEST_ID_HEADER];

  if (Array.isArray(rawHeader)) {
    return rawHeader[0];
  }

  return rawHeader;
};

export const RequestIdMiddleware = (
  request: RequestWithId,
  response: ResponseWithHeaders,
  next: Next,
): void => {
  const requestIdHeader = readRequestIdHeader(request);
  const requestId =
    typeof requestIdHeader === 'string' && requestIdHeader.trim() !== ''
      ? requestIdHeader
      : randomUUID();

  request.requestId = requestId;
  response.setHeader(REQUEST_ID_HEADER, requestId);

  next();
};
