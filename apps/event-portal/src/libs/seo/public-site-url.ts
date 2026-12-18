import { resolveEventPortalBaseUrl } from '@nx-playground/constants';

/** Public absolute origin for sitemap / robots / canonical (Hobby LIVE). */
export function publicSiteUrl(): string {
  return resolveEventPortalBaseUrl(
    typeof process !== 'undefined' ? process.env : undefined
  );
}
