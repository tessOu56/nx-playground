import {
  type AiSearchCatalogProvenanceLocale,
  aiSearchCatalogProvenanceUrlForListingSource,
} from '@nx-playground/constants';

import { demoCopy } from '@/libs/i18n/demo-copy';

function provenanceLocale(locale: string): AiSearchCatalogProvenanceLocale | undefined {
  if (locale === 'zh-TW' || locale === 'en') return locale;
  return undefined;
}

export function ExhibitionDataProvenanceLink({
  listingSource,
  locale,
  eventId,
  officialUrl,
  className = '',
  dataTestId,
}: {
  listingSource?: string;
  locale: string;
  eventId?: string;
  officialUrl?: string;
  className?: string;
  dataTestId?: string;
}) {
  const href = aiSearchCatalogProvenanceUrlForListingSource(listingSource, undefined, {
    eventId,
    officialUrl,
    locale: provenanceLocale(locale),
  });
  if (!href) return null;

  const copy = demoCopy(locale);

  return (
    <a
      href={href}
      target='_blank'
      rel='noopener noreferrer'
      className={
        className ||
        'text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground'
      }
      data-testid={dataTestId}
    >
      {copy.viewDataSourceFreshness}
      <span className='sr-only'>（{copy.externalLink}）</span>
    </a>
  );
}

export function exhibitionAiSearchProvenanceHref(
  listingSource: string | undefined,
  locale: string,
  event: { id: string; sourceUrl?: string }
): string | null {
  return aiSearchCatalogProvenanceUrlForListingSource(listingSource, undefined, {
    eventId: event.id,
    officialUrl: event.sourceUrl,
    locale: provenanceLocale(locale),
  });
}