export const REQUEST_ID_HEADER = 'X-Request-Id';
export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
export const IDEMPOTENT_REPLAYED_HEADER = 'X-Idempotent-Replayed';

export function resolveRequestId(incoming: string | null | undefined): string {
  const trimmed = incoming?.trim();
  if (trimmed && trimmed.length > 0 && trimmed.length <= 128) {
    return trimmed;
  }
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function readRequestIdFromHeaders(
  headers: Headers | { get(name: string): string | null }
): string | undefined {
  return (
    headers.get(REQUEST_ID_HEADER) ??
    headers.get(REQUEST_ID_HEADER.toLowerCase()) ??
    undefined
  );
}