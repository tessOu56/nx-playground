import { getSiteOrigin } from '@/libs/seo/site-origin';

/** Public absolute origin for sitemap / robots / canonical / LINE share. */
export function publicSiteUrl(): string {
  return getSiteOrigin();
}
