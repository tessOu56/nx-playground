import { getEvent, listEvents } from '@nx-playground/api-client/event-stack';

import { isFixtureCatalogEnabled } from './labelled-demo-catalog';
import {
  getExhibitionById,
  hitToPortalEvent,
  hitToPortalEventDetail,
  searchExhibitions,
} from '../exhibition-search';
import {
  enrichEventStackEvent,
  enrichEventStackEvents,
} from './event-stack-fixture-enrich';
import { toPortalEventDetail, toPublicCatalogEvents } from './event-stack-map';

/** Server-safe fetchers — no React Query, so RSC / prefetch can import this module. */

export async function fetchPortalEvents() {
  if (isFixtureCatalogEnabled()) {
    const result = await searchExhibitions({
      keyword: '',
      dateMode: 'all',
      limit: 48,
      now: new Date(),
    });
    return result.items.map(hitToPortalEvent);
  }
  try {
    const page = await listEvents({ limit: 50 });
    return toPublicCatalogEvents(enrichEventStackEvents(page.items));
  } catch {
    const result = await searchExhibitions({
      keyword: '',
      dateMode: 'all',
      limit: 48,
      now: new Date(),
    });
    return result.items.map(hitToPortalEvent);
  }
}

export async function fetchPortalEvent(eventId: string) {
  if (isFixtureCatalogEnabled()) {
    const found = await getExhibitionById(eventId);
    if (!found) {
      throw new Error(`labelled-demo event ${eventId} not found`);
    }
    return hitToPortalEventDetail(found.item);
  }
  try {
    const event = enrichEventStackEvent(await getEvent(eventId));
    return toPortalEventDetail(event);
  } catch {
    const found = await getExhibitionById(eventId);
    if (!found) {
      throw new Error(`labelled-demo event ${eventId} not found`);
    }
    return hitToPortalEventDetail(found.item);
  }
}
