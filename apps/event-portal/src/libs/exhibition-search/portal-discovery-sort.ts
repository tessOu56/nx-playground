import { eventListKind } from '@/libs/api/event-stack-map';
import type { Event } from '@/types';

import type { ExhibitionHit } from './types';

const FEATURED_REGIONS = new Set<Event['region']>(['TAIPEI', 'TOKYO']);

function eventEndAt(
  event: Pick<Event, 'date' | 'endsAt'>
): Date {
  if (event.endsAt) {
    const end = new Date(event.endsAt);
    if (!Number.isNaN(end.getTime())) return end;
  }
  return new Date(`${event.date}T23:59:59.999Z`);
}

export function isPortalDiscoveryEnded(
  event: Pick<Event, 'status' | 'date' | 'endsAt' | 'sessions'>,
  now = new Date()
): boolean {
  const kind = eventListKind(event as Event);
  if (kind === 'completed' || kind === 'sale_ended' || kind === 'cancelled') {
    return true;
  }
  return eventEndAt(event).getTime() < now.getTime();
}

function featuredActiveRegion(
  region: ExhibitionHit['region'] | Event['region'] | undefined,
  ended: boolean
): boolean {
  return !ended && !!region && FEATURED_REGIONS.has(region);
}

export function comparePortalDiscoveryEvents(
  a: Event,
  b: Event,
  now = new Date()
): number {
  void now;
  const aEnded = isPortalDiscoveryEnded(a, now);
  const bEnded = isPortalDiscoveryEnded(b, now);
  if (aEnded !== bEnded) return aEnded ? 1 : -1;

  const aFeatured = featuredActiveRegion(a.region, aEnded);
  const bFeatured = featuredActiveRegion(b.region, bEnded);
  if (aFeatured !== bFeatured) return aFeatured ? -1 : 1;

  const startDiff =
    new Date(`${a.date}T00:00:00.000Z`).getTime() -
    new Date(`${b.date}T00:00:00.000Z`).getTime();
  if (startDiff !== 0) return startDiff;
  return a.id.localeCompare(b.id);
}

export function sortPortalDiscoveryEvents(
  events: Event[],
  now = new Date()
): Event[] {
  return [...events].sort((left, right) =>
    comparePortalDiscoveryEvents(left, right, now)
  );
}

export function compareDefaultCatalogHits(
  a: ExhibitionHit,
  b: ExhibitionHit,
  now: Date
): number {
  const aEnded = a.endDate < now;
  const bEnded = b.endDate < now;
  if (aEnded !== bEnded) return aEnded ? 1 : -1;

  const aFeatured = featuredActiveRegion(a.region, aEnded);
  const bFeatured = featuredActiveRegion(b.region, bEnded);
  if (aFeatured !== bFeatured) return aFeatured ? -1 : 1;

  if (b.rank !== a.rank) return b.rank - a.rank;
  return a.startDate.getTime() - b.startDate.getTime();
}