/**
 * Collector `source` keys that AI Search Portal exposes as verified public catalog
 * slices (museum / venue official scrapers). Used for cross-site provenance links only —
 * not for dates, prices, or registration on event-portal.
 */
export const VERIFIED_PUBLIC_COLLECTOR_SOURCES = [
  'tfam-official',
  'huashan1914',
  'songshanculturalpark',
  'nact-tokyo',
  'mori-art-museum',
  'teien-art-museum',
  'mot-tokyo',
  '2121-design-sight',
] as const;

export type VerifiedPublicCollectorSource =
  (typeof VERIFIED_PUBLIC_COLLECTOR_SOURCES)[number];

const verifiedPublicCollectorSourceSet: ReadonlySet<string> = new Set(
  VERIFIED_PUBLIC_COLLECTOR_SOURCES
);

export function isVerifiedPublicCollectorSource(
  source: string | undefined | null
): source is VerifiedPublicCollectorSource {
  return (
    typeof source === 'string' &&
    verifiedPublicCollectorSourceSet.has(source.trim())
  );
}