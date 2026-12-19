import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseEventClosureSchedule } from '@nx-playground/api-fixtures';

import { filterCatalog, matchesVisitDateFilter, uniqueCategories } from './catalog-filters';
import type { Event } from '../../types';

function listing(partial: Partial<Event> & Pick<Event, 'id' | 'title'>): Event {
  return {
    vendorId: 'vendor-stack',
    description: '',
    date: '2026-10-19',
    location: '台北',
    price: 0,
    image: '',
    likes: 0,
    attendees: 0,
    capacity: 0,
    category: '展覽',
    tags: [],
    status: 'ongoing',
    sessions: [],
    ...partial,
  };
}

describe('catalog-filters', () => {
  const now = new Date('2026-10-19T04:00:00.000Z');
  const listings = [
    listing({
      id: 'tfam',
      title: 'TFAM',
      region: 'TAIPEI',
      category: '展覽',
      status: 'ongoing',
      date: '2026-10-04',
      endsAt: '2026-12-27T10:00:00.000Z',
    }),
    listing({
      id: 'nact',
      title: 'NACT Tokyo',
      region: 'TOKYO',
      category: '展覧会',
      status: 'upcoming',
      date: '2026-10-22',
      endsAt: '2027-01-12T10:00:00.000Z',
    }),
    listing({
      id: 'summer',
      title: '夏日開源小聚',
      region: 'TAIPEI',
      category: '社群',
      status: 'completed',
      date: '2026-07-12',
      endsAt: '2026-07-13T10:00:00.000Z',
    }),
  ];

  it('keeps only published free admission when asked', () => {
    const priced = [
      listing({ id: 'free', title: 'Free show', priceText: 'Free' }),
      listing({
        id: 'mixed',
        title: 'Mixed',
        priceText: 'Free（開幕座談 ¥3,000 現地）',
      }),
      listing({ id: 'paid', title: 'Paid', priceText: 'NT$200 現場' }),
    ];
    assert.deepEqual(
      filterCatalog(priced, {
        query: '',
        city: 'all',
        dates: 'all',
        category: '',
        admission: 'free',
        now,
      }).map(event => event.id),
      ['free']
    );
  });

  it('filters by city, category, and keyword', () => {
    assert.equal(
      filterCatalog(listings, {
        query: 'tokyo',
        city: 'all',
        dates: 'all',
        category: '',
        now,
      }).map(event => event.id).join(','),
      'nact'
    );
    assert.equal(
      filterCatalog(listings, {
        query: '',
        city: 'TAIPEI',
        dates: 'all',
        category: '',
        now,
      }).length,
      2
    );
    assert.deepEqual(uniqueCategories(listings), ['展覧会', '展覽', '社群']);
  });

  it('filters by date window without inventing listings', () => {
    assert.deepEqual(
      filterCatalog(listings, {
        query: '',
        city: 'all',
        dates: 'now',
        category: '',
        now,
      }).map(event => event.id),
      ['tfam']
    );
    assert.deepEqual(
      filterCatalog(listings, {
        query: '',
        city: 'all',
        dates: 'past',
        category: '',
        now,
      }).map(event => event.id),
      ['summer']
    );
  });

  it('filters by visit date within run vs open that day', () => {
    const closures = parseEventClosureSchedule({
      periods: [{ startDate: '2026-12-28', endDate: '2027-01-05' }],
    });
    const nact = listing({
      id: 'event_ext_nact_shojo_manga',
      title: 'NACT',
      region: 'TOKYO',
      date: '2026-10-28',
      endsAt: '2027-02-08T08:30:00.000Z',
      timezone: 'Asia/Tokyo',
      closures,
    });
    assert.equal(
      matchesVisitDateFilter(nact, '2026-12-30', 'within_run'),
      true
    );
    assert.equal(
      matchesVisitDateFilter(nact, '2026-12-30', 'open_that_day'),
      false
    );
    assert.deepEqual(
      filterCatalog([nact], {
        query: '',
        city: 'all',
        dates: 'all',
        category: '',
        visitDate: '2026-12-30',
        visitMode: 'open_that_day',
      }),
      []
    );
    assert.equal(
      matchesVisitDateFilter(nact, '2026-12-29', 'open_that_day'),
      false
    );
  });

  it('drops summary-only listings for open_that_day when hours are unknown', () => {
    const external = listing({
      id: 'event_ext_tfam_demo',
      title: 'External',
      region: 'TAIPEI',
      date: '2026-10-01',
      endsAt: '2027-03-01T10:00:00.000Z',
      summaryOnly: true,
      sessions: [],
    });
    assert.equal(
      matchesVisitDateFilter(external, '2026-12-29', 'open_that_day'),
      false
    );
    assert.equal(
      matchesVisitDateFilter(external, '2026-12-29', 'within_run'),
      true
    );
  });
});
