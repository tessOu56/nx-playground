/**
 * Cache-Control policies for event-portal HTTP responses.
 * Mutations and user-specific reads stay private/no-store.
 */

export const CACHE_POLICY = {
  NO_STORE: 'no-store',
  /** Public exhibition catalog (fixture BFF). */
  PUBLIC_CATALOG: 'public, max-age=60, stale-while-revalidate=300',
  /** Health probe JSON — short TTL, safe to revalidate. */
  PUBLIC_HEALTH: 'public, max-age=15, stale-while-revalidate=60',
} as const;

export type CachePolicy = (typeof CACHE_POLICY)[keyof typeof CACHE_POLICY];

export function cacheControlHeader(policy: CachePolicy): string {
  return policy;
}

export function jsonResponseHeaders(
  cacheControl: CachePolicy = CACHE_POLICY.NO_STORE
): HeadersInit {
  return {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': cacheControlHeader(cacheControl),
  };
}