import type { EventRecord } from './types.js';

function catalogKind(event: EventRecord): string | undefined {
  const data = event.data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const kind = (data as { kind?: unknown }).kind;
    return typeof kind === 'string' ? kind : undefined;
  }
  return undefined;
}

/** Events listed on the attendee portal (Metalcraft-owned program only). */
export function isMetalcraftPortalCatalogEvent(event: EventRecord): boolean {
  if (event.status === 'draft') return false;
  if (event.source !== 'metalcraft') return false;
  const kind = catalogKind(event);
  return (
    kind === 'exhibition' || kind === 'talk' || kind === 'workshop'
  );
}

function exhibitionLikeKind(event: EventRecord): boolean {
  const kind = catalogKind(event);
  return kind === 'exhibition' || kind === 'talk' || kind === 'workshop';
}

/** Published rows on attendee portal list/search: `event_mc_*` demos and `event_ext_*` exhibitions. */
export function isAttendeePortalCatalogEvent(event: EventRecord): boolean {
  if (event.status === 'draft') return false;
  // Published legacy seed rows stay reachable in the demo-events section.
  if (event.source === 'legacy-seed') return event.status === 'published';
  if (!exhibitionLikeKind(event)) return false;
  if (event.id.startsWith('event_mc_')) {
    return event.source === 'metalcraft';
  }
  if (event.id.startsWith('event_ext_')) {
    return true;
  }
  return event.source === 'metalcraft';
}