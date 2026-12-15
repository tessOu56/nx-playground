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