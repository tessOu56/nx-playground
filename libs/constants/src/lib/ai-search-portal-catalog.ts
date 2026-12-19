import {
  type DeploymentUrlEnv,
  resolveAiSearchBaseUrl,
} from './deployment-urls';
import {
  type VerifiedPublicCollectorSource,
  isVerifiedPublicCollectorSource,
} from './verified-public-collector-sources';

/** Referrer tag on AI Search Portal catalog-search deep links from event-portal. */
export const AI_SEARCH_CATALOG_REFERRER_SOURCE = 'nx-playground' as const;

export function buildAiSearchCatalogProvenanceUrl(
  eventSource: VerifiedPublicCollectorSource,
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string {
  const base = resolveAiSearchBaseUrl(env);
  const params = new URLSearchParams({
    source: AI_SEARCH_CATALOG_REFERRER_SOURCE,
    eventSource,
    scope: 'public',
  });
  return `${base}/catalog-search?${params.toString()}`;
}

/**
 * When `listingSource` maps to a verified public collector, returns the AI Search
 * Portal provenance URL; otherwise `null` (do not link to an empty catalog view).
 */
export function aiSearchCatalogProvenanceUrlForListingSource(
  listingSource: string | undefined | null,
  env?: DeploymentUrlEnv
): string | null {
  if (!isVerifiedPublicCollectorSource(listingSource)) {
    return null;
  }
  return buildAiSearchCatalogProvenanceUrl(listingSource, env);
}