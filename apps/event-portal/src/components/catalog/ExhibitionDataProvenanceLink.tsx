import { aiSearchCatalogProvenanceUrlForListingSource } from '@nx-playground/constants';

import { demoCopy } from '@/libs/i18n/demo-copy';

export function ExhibitionDataProvenanceLink({
  listingSource,
  locale,
  className = '',
  dataTestId,
}: {
  listingSource?: string;
  locale: string;
  className?: string;
  dataTestId?: string;
}) {
  const href = aiSearchCatalogProvenanceUrlForListingSource(listingSource);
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