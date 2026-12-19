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

export type AiSearchCatalogProvenanceLocale = 'zh-TW' | 'en';

export type AiSearchCatalogProvenanceContext = {
  eventId?: string;
  officialUrl?: string;
  locale?: AiSearchCatalogProvenanceLocale;
};

/** Only https exhibition pages are forwarded to ASP (http, junk, non-URLs omitted). */
export function provenanceOfficialHttpsUrl(
  raw: string | undefined | null
): string | null {
  if (typeof raw !== 'string' || !raw.trim().startsWith('https://')) {
    return null;
  }
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function buildAiSearchCatalogProvenanceUrl(
  eventSource: VerifiedPublicCollectorSource,
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined,
  context?: AiSearchCatalogProvenanceContext
): string {
  const base = resolveAiSearchBaseUrl(env);
  const params = new URLSearchParams({
    source: AI_SEARCH_CATALOG_REFERRER_SOURCE,
    eventSource,
    scope: 'public',
  });
  const eventId = context?.eventId?.trim();
  if (eventId) {
    params.set('eventId', eventId);
  }
  const official = provenanceOfficialHttpsUrl(context?.officialUrl);
  if (official) {
    params.set('officialUrl', official);
  }
  if (
    context?.locale === 'zh-TW' ||
    context?.locale === 'en'
  ) {
    params.set('eventLocale', context.locale);
  }
  return `${base}/catalog-search?${params.toString()}`;
}

/**
 * When `listingSource` maps to a verified public collector, returns the AI Search
 * Portal provenance URL; otherwise `null` (do not link to an empty catalog view).
 */
export function aiSearchCatalogProvenanceUrlForListingSource(
  listingSource: string | undefined | null,
  env?: DeploymentUrlEnv,
  context?: AiSearchCatalogProvenanceContext
): string | null {
  if (!isVerifiedPublicCollectorSource(listingSource)) {
    return null;
  }
  return buildAiSearchCatalogProvenanceUrl(listingSource, env, context);
}