import { listEvents, type EventStackEvent } from '@nx-playground/api-client';

export async function fetchAllCatalogEvents(): Promise<EventStackEvent[]> {
  const limit = 50;
  let page = 1;
  const items: EventStackEvent[] = [];
  for (;;) {
    const res = await listEvents({ page, limit });
    items.push(...res.items);
    if (page >= res.totalPages || res.items.length === 0) break;
    page += 1;
  }
  return items;
}

export function isMetalcraftOwned(event: EventStackEvent): boolean {
  if (event.source?.toLowerCase() === 'metalcraft') return true;
  const data = event.data ?? {};
  const organizer = String(
    data.organizer ?? data.organizerName ?? ''
  );
  return organizer.includes('Metalcraft') || organizer.includes('Plinth');
}

function windowsOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const a0 = Date.parse(aStart);
  const a1 = Date.parse(aEnd);
  const b0 = Date.parse(bStart);
  const b1 = Date.parse(bEnd);
  if ([a0, a1, b0, b1].some(Number.isNaN)) return false;
  return a0 <= b1 && b0 <= a1;
}

function regionLabel(event: EventStackEvent): string {
  return event.region ?? '未標 region';
}

function monthKey(startDate: string): string {
  const d = new Date(startDate);
  if (Number.isNaN(d.getTime())) return '無效日期';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function increment(map: Record<string, number>, key: string): void {
  map[key] = (map[key] ?? 0) + 1;
}

export type MarketAnalysisResult = {
  totalEvents: number;
  metalcraftOwnedCount: number;
  byRegion: Array<{ label: string; count: number }>;
  byMonth: Array<{ label: string; count: number }>;
  byCategory: Array<{ label: string; count: number }>;
  byTag: Array<{ label: string; count: number }>;
  overlapWithMetalcraft: Array<{
    eventId: string;
    title: string;
    overlappingMetalcraftCount: number;
  }>;
};

export function analyzeCatalogEvents(
  events: EventStackEvent[]
): MarketAnalysisResult {
  const byRegion: Record<string, number> = {};
  const byMonth: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  const byTag: Record<string, number> = {};

  const metalcraft = events.filter(isMetalcraftOwned);
  const catalog = events.filter(e => !isMetalcraftOwned(e));

  for (const event of events) {
    increment(byRegion, regionLabel(event));
    increment(byMonth, monthKey(event.startDate));
    const data = event.data ?? {};
    const category = typeof data.category === 'string' ? data.category : '';
    if (category.trim()) increment(byCategory, category.trim());
    const tagLists: string[][] = [];
    if (Array.isArray(event.tags)) tagLists.push(event.tags);
    if (Array.isArray(data.tags)) tagLists.push(data.tags as string[]);
    for (const tags of tagLists) {
      for (const tag of tags) {
        if (typeof tag === 'string' && tag.trim()) {
          increment(byTag, tag.trim());
        }
      }
    }
  }

  const overlapWithMetalcraft = catalog.map(event => {
    const count = metalcraft.filter(mc =>
      windowsOverlap(
        event.startDate,
        event.endDate,
        mc.startDate,
        mc.endDate
      )
    ).length;
    return {
      eventId: event.id,
      title: event.title,
      overlappingMetalcraftCount: count,
    };
  }).filter(row => row.overlappingMetalcraftCount > 0);

  const toSortedRows = (map: Record<string, number>) =>
    Object.entries(map)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    totalEvents: events.length,
    metalcraftOwnedCount: metalcraft.length,
    byRegion: toSortedRows(byRegion),
    byMonth: toSortedRows(byMonth),
    byCategory: toSortedRows(byCategory),
    byTag: toSortedRows(byTag),
    overlapWithMetalcraft: overlapWithMetalcraft.sort(
      (a, b) =>
        b.overlappingMetalcraftCount - a.overlappingMetalcraftCount ||
        a.title.localeCompare(b.title)
    ),
  };
}