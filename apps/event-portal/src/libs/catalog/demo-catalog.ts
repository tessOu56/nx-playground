import type { Event } from '../../types';

/** Legacy seed and non Taipei/Tokyo rows kept for feature demos, not the exhibition catalog. */
export function isDemoCatalogEvent(
  event: Pick<Event, 'id' | 'region' | 'listingSource'>
): boolean {
  if (event.listingSource === 'legacy-seed') return true;
  if (event.id === 'event_nestjs' || event.id === 'event_summer') return true;
  if (event.region !== 'TAIPEI' && event.region !== 'TOKYO') return true;
  return false;
}

export function splitDemoCatalogEvents<T extends Pick<Event, 'id' | 'region' | 'listingSource'>>(
  events: T[]
): { exhibitions: T[]; demos: T[] } {
  const exhibitions: T[] = [];
  const demos: T[] = [];
  for (const event of events) {
    if (isDemoCatalogEvent(event)) demos.push(event);
    else exhibitions.push(event);
  }
  return { exhibitions, demos };
}
