/**
 * Event-stack client — same OpenAPI as Nest dump / api-mock.
 * Switch runtime with NEXT_PUBLIC_API_BASE_URL | VITE_API_BASE_URL
 * (http://localhost:3001/api live, http://localhost:3011/api mock).
 */
export {
  getEventStackBaseUrl,
  eventStackRequest,
  shouldUseLabelledDemoBff,
  labelledDemoBffBaseUrl,
} from './http';
export type { EventStackRequestOptions } from './http';
export {
  IDEMPOTENCY_KEY_HEADER,
  IDEMPOTENT_REPLAYED_HEADER,
  REQUEST_ID_HEADER,
  EventStackHttpError,
  isStructuredApiError,
  readRequestIdFromHeaders,
  resolveRequestId,
  structuredErrorBody,
  type StructuredApiError,
} from './write-path';
export * from './types';
export * from './operations';
// Hooks stay off this entry so Next.js Server Components can import fetch ops.
