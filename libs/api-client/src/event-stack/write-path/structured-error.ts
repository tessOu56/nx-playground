export type StructuredApiError = {
  code: string;
  message: string;
  requestId: string;
  details?: unknown;
};

export function isStructuredApiError(body: unknown): body is StructuredApiError {
  if (typeof body !== 'object' || body === null) return false;
  const record = body as Record<string, unknown>;
  return (
    typeof record.code === 'string' &&
    typeof record.message === 'string' &&
    typeof record.requestId === 'string'
  );
}

export function structuredErrorBody(
  code: string,
  message: string,
  requestId: string,
  details?: unknown
): StructuredApiError {
  return details === undefined
    ? { code, message, requestId }
    : { code, message, requestId, details };
}

export class EventStackHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string;
  readonly details?: unknown;

  constructor(status: number, body: StructuredApiError) {
    super(body.message);
    this.name = 'EventStackHttpError';
    this.status = status;
    this.code = body.code;
    this.requestId = body.requestId;
    this.details = body.details;
  }
}