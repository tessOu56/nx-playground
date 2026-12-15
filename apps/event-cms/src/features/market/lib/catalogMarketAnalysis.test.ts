import type { EventStackEvent } from '@nx-playground/api-client';
import { describe, expect, it } from 'vitest';

import { analyzeCatalogEvents, isMetalcraftOwned } from './catalogMarketAnalysis';

const base = (overrides: Partial<EventStackEvent>): EventStackEvent => ({
  id: 'e1',
  title: 'T',
  startDate: '2026-06-01T10:00:00.000Z',
  endDate: '2026-06-01T18:00:00.000Z',
  status: 'published',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('isMetalcraftOwned', () => {
  it('detects source metalcraft', () => {
    expect(isMetalcraftOwned(base({ source: 'metalcraft' }))).toBe(true);
  });

  it('detects organizer in data', () => {
    expect(
      isMetalcraftOwned(
        base({ data: { organizer: 'Metalcraft · The Plinth Gallery' } })
      )
    ).toBe(true);
  });
});

describe('analyzeCatalogEvents', () => {
  it('counts overlap windows with metalcraft events', () => {
    const events: EventStackEvent[] = [
      base({
        id: 'mc',
        source: 'metalcraft',
        startDate: '2026-06-01T09:00:00.000Z',
        endDate: '2026-06-01T20:00:00.000Z',
        region: 'TAIPEI',
      }),
      base({
        id: 'ext',
        title: 'External',
        region: 'TOKYO',
        startDate: '2026-06-01T12:00:00.000Z',
        endDate: '2026-06-01T14:00:00.000Z',
        tags: ['art'],
        data: { category: '展覽' },
      }),
    ];
    const result = analyzeCatalogEvents(events);
    expect(result.metalcraftOwnedCount).toBe(1);
    expect(result.overlapWithMetalcraft).toHaveLength(1);
    expect(result.overlapWithMetalcraft[0]?.overlappingMetalcraftCount).toBe(1);
    expect(result.byRegion.find(r => r.label === 'TOKYO')?.count).toBe(1);
  });
});