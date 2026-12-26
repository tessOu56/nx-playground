import type { EventDetail } from '@/types';
import { JsonLdScript } from '@/libs/seo/json-ld-script';
import {
  buildJsonLdBreadcrumbList,
  buildJsonLdExhibitionEvent,
  buildJsonLdWebApplication,
  buildJsonLdWebSite,
} from '@/libs/seo/json-ld';
import { siteDescription } from '@/libs/seo/metadata';
import { DEFAULT_LOCALE } from '@/libs/constants';
import { absoluteLocaleUrl } from '@/libs/seo/site-origin';

const DEFAULT_DESCRIPTION = siteDescription(DEFAULT_LOCALE);

export function WebsiteJsonLd({ locale = DEFAULT_LOCALE }: { locale?: string }) {
  return (
    <JsonLdScript
      id='website-jsonld'
      data={buildJsonLdWebSite({
        locale,
        description: siteDescription(locale) || DEFAULT_DESCRIPTION,
      })}
    />
  );
}

export function WebApplicationJsonLd({
  locale = DEFAULT_LOCALE,
}: {
  locale?: string;
}) {
  return (
    <JsonLdScript
      id='webapplication-jsonld'
      data={buildJsonLdWebApplication({
        locale,
        description: siteDescription(locale) || DEFAULT_DESCRIPTION,
      })}
    />
  );
}

export function EventJsonLd({
  event,
  locale = DEFAULT_LOCALE,
}: {
  event: EventDetail;
  locale?: string;
}) {
  return (
    <JsonLdScript
      id='event-jsonld'
      data={buildJsonLdExhibitionEvent({
        event,
        locale,
        canonicalUrl: absoluteLocaleUrl(locale, `/events/${event.id}`),
      })}
    />
  );
}

export function BreadcrumbJsonLd({
  items,
}: {
  items: Array<{ name: string; url?: string; path?: string }>;
}) {
  return (
    <JsonLdScript
      id='breadcrumb-jsonld'
      data={buildJsonLdBreadcrumbList(
        items.map(item => ({
          name: item.name,
          path: item.path ?? new URL(item.url ?? '/').pathname,
        }))
      )}
    />
  );
}
