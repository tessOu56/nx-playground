import { localePath } from '@/libs/seo/site-origin';
import { eventPageStructuredData } from '@/libs/seo/json-ld';
import { JsonLdScript } from '@/libs/seo/json-ld-script';
import { SITE_NAME } from '@/libs/seo/brand';
import type { EventDetail } from '@/types';

export function ExhibitionJsonLd({
  event,
  locale,
}: {
  event: EventDetail;
  locale: string;
}) {
  const breadcrumbs = [
    { name: SITE_NAME, path: localePath(locale, '') },
    { name: 'Exhibitions', path: localePath(locale, '/events') },
    { name: event.title, path: localePath(locale, `/events/${event.id}`) },
  ];

  return (
    <JsonLdScript
      id='exhibition-jsonld'
      data={eventPageStructuredData({ event, locale, breadcrumbs })}
    />
  );
}
