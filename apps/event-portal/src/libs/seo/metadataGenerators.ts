/**
 * 頁面 metadata 生成器
 */

import type { Metadata } from 'next';

import { catalogImageSrc, PLACEHOLDER_EVENT_IMAGE } from '@/libs/api/catalog-image';
import { resolvePortalExhibition } from '@/libs/exhibition-search/load-portal';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { FACETED_ROBOTS, PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';
import { SITE_NAME } from '@/libs/seo/brand';
import { portalBrandSuffix } from '@/libs/seo/site-brand';

export async function generateEventMetadata({
  params,
}: {
  params: Promise<{ eventId: string; locale?: string }>;
}): Promise<Metadata> {
  const { eventId, locale = 'zh-TW' } = await params;
  const copy = demoCopy(locale);
  const resolved = await resolvePortalExhibition(eventId);

  // Missing listings 404 from the page, not metadata — a layout-level
  // notFound() skipped the exhibition not-found UI.
  if (resolved.status === 'missing') {
    return portalMetadata({
      locale,
      path: `/events/${eventId}`,
      title: `${copy.notFound} — ${portalBrandSuffix(locale)}`,
      description: copy.notFoundHint,
      robots: { index: false, follow: true },
    });
  }

  if (resolved.status === 'error') {
    return portalMetadata({
      locale,
      path: `/events/${eventId}`,
      title: `${copy.loadError} — ${portalBrandSuffix(locale)}`,
      description: copy.loadErrorHint,
      robots: { index: false, follow: true },
    });
  }

  const event = resolved.event;
  const image = catalogImageSrc(event.image);
  const extraImage =
    image !== PLACEHOLDER_EVENT_IMAGE
      ? { imageUrl: image, imageAlt: event.title }
      : {};

  return portalMetadata({
    locale,
    path: `/events/${event.id}`,
    title: titledPage(SITE_NAME, event.title),
    description: event.description || copy.metaDescription,
    ...extraImage,
  });
}

export async function generatePrivateMetadata({
  params,
  path,
  title,
  description,
}: {
  params: Promise<{ locale: string }>;
  path: string;
  title: string;
  description: string;
}): Promise<Metadata> {
  const { locale } = await params;
  return portalMetadata({
    locale,
    path,
    title: titledPage(SITE_NAME, title),
    description,
    robots: PRIVATE_ROBOTS,
  });
}

export { FACETED_ROBOTS, PRIVATE_ROBOTS };
