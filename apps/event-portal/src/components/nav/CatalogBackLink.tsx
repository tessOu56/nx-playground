'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';

import {
  catalogPath,
  readRememberedCatalogHref,
} from '@/libs/api/catalog-query';

function subscribeCatalogHref() {
  return () => undefined;
}

export function CatalogBackLink({
  locale,
  label,
}: {
  locale: string;
  label: string;
}) {
  const fallback = catalogPath(locale);
  const href = useSyncExternalStore(
    subscribeCatalogHref,
    () => readRememberedCatalogHref(locale, fallback),
    () => fallback
  );

  return (
    <div className='mb-4'>
      <Link
        href={href}
        aria-label={label}
        className='inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted'
      >
        ← {label}
      </Link>
    </div>
  );
}
