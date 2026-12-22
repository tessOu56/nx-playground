import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { exhibitionSearchFromCatalog } from './parse';
import { getExhibitionById, searchExhibitions } from './search';
import { sampleDocuments } from './sample';

const NOW = new Date('2026-10-19T02:00:00.000Z');
const VISIT_DAY = new Date('2026-12-29T12:00:00.000Z');

describe('searchExhibitions sample fallback', () => {
  const previous = process.env.DATABASE_URL;

  afterEach(() => {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  });

  it('returns ranked Metalcraft exhibitions without DATABASE_URL', async () => {
    delete process.env.DATABASE_URL;
    const result = await searchExhibitions({
      keyword: 'anvil',
      now: NOW,
      limit: 10,
    });
    assert.equal(result.source, 'sample');
    assert.ok(result.items.length >= 1);
    assert.equal(result.items[0].id, 'event_mc_anvil_open');
    assert.ok(result.items[0].rank > 0);
  });

  it('keeps published free listings when admission=free', async () => {
    delete process.env.DATABASE_URL;
    const result = await searchExhibitions({
      keyword: '',
      dateMode: 'all',
      admission: 'free',
      now: NOW,
      limit: 48,
    });
    assert.equal(result.source, 'sample');
    assert.ok(result.items.length >= 1);
    assert.ok(
      result.items.every(item => {
        const text = item.priceText?.trim() ?? '';
        return /^(free|免費|無料)/i.test(text) && !/(?:nt\$|¥|￥)\s*\d/i.test(text);
      })
    );
  });

  it('filters sample data by city', async () => {
    delete process.env.DATABASE_URL;
    const result = await searchExhibitions({
      keyword: '',
      region: 'TOKYO',
      dateMode: 'all',
      now: NOW,
    });
    assert.equal(result.source, 'sample');
    assert.ok(result.items.length >= 1);
    assert.ok(result.items.every(item => item.region === 'TOKYO'));
    assert.ok(result.items.some(item => item.id === 'event_mc_tokyo_showcase'));
  });

  it('returns no sample hits for a nonsense keyword', async () => {
    delete process.env.DATABASE_URL;
    const result = await searchExhibitions({
      keyword: 'zzzznotfoundxyz',
      now: NOW,
      limit: 10,
    });
    assert.equal(result.source, 'sample');
    assert.equal(result.items.length, 0);
  });

  it('looks up a Metalcraft exhibition by id', async () => {
    delete process.env.DATABASE_URL;
    const found = await getExhibitionById('event_mc_forged_light');
    assert.equal(found?.source, 'sample');
    assert.equal(found?.item.title.includes('Forged Light'), true);
    const ext = await getExhibitionById('event_ext_tfam_ispy_love');
    assert.equal(ext?.source, 'sample');
    assert.equal(ext?.item.id, 'event_ext_tfam_ispy_love');
    assert.equal(await getExhibitionById('missing-id'), null);
  });

  it('applies open_that_day on 2026-12-29 for zh-TW / ja parity inputs', async () => {
    delete process.env.DATABASE_URL;
    const catalogTotal = sampleDocuments().length;
    const zhInput = exhibitionSearchFromCatalog(
      {
        q: '',
        city: 'all',
        dates: 'all',
        category: '',
        visitDate: '2026-12-29',
        visitMode: 'open_that_day',
      },
      VISIT_DAY,
      48
    );
    const jaInput = exhibitionSearchFromCatalog(
      {
        q: '',
        city: 'all',
        dates: 'all',
        category: '',
        visitDate: '2026-12-29',
        visitMode: 'open_that_day',
      },
      VISIT_DAY,
      48
    );
    const zh = await searchExhibitions(zhInput);
    const ja = await searchExhibitions(jaInput);
    assert.equal(zh.source, 'sample');
    assert.equal(ja.source, 'sample');
    assert.ok(zh.items.length < catalogTotal);
    assert.ok(
      zh.items.length >= 5,
      `expected confirmed open exhibitions on 2026-12-29, got ${zh.items.length}`
    );
    assert.deepEqual(
      zh.items.map(item => item.id).sort(),
      ja.items.map(item => item.id).sort()
    );
    assert.equal(
      zh.items.some(item => item.id === 'event_ext_nact_shojo_manga'),
      false
    );
    assert.equal(
      zh.items.some(item => item.startDate > new Date('2027-04-01')),
      false
    );
  });

  it('does not embed a query when DATABASE_URL is unset', async () => {
    delete process.env.DATABASE_URL;
    let called = false;
    await searchExhibitions(
      { keyword: 'design', now: NOW },
      {
        embedQuery: async () => {
          called = true;
          return { model: 'x', dimensions: 3, values: [1, 0, 0] };
        },
      }
    );
    assert.equal(called, false);
  });
});

describe('searchExhibitions postgres hybrid fallback', () => {
  const previous = process.env.DATABASE_URL;

  afterEach(() => {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  });

  it('passes the query embedding into SQL when the provider returns one', async () => {
    process.env.DATABASE_URL = 'postgresql://example/event_stack';
    let received: unknown = 'unset';
    const result = await searchExhibitions(
      { keyword: '攝影', now: NOW },
      {
        exhibitionSql: (async () => []) as never,
        embedQuery: async () => ({
          model: 'text-embedding-3-small',
          dimensions: 3,
          values: [0.1, 0.2, 0.3],
        }),
        searchSql: async (_input, _sqlFn, embedding) => {
          received = embedding ?? null;
          return [];
        },
      }
    );
    assert.equal(result.source, 'postgres');
    assert.deepEqual(received, {
      model: 'text-embedding-3-small',
      dimensions: 3,
      values: [0.1, 0.2, 0.3],
    });
  });

  it('post-filters postgres rows with rankDocuments visit rules', async () => {
    process.env.DATABASE_URL = 'postgresql://example/event_stack';
    const shojo = sampleDocuments().find(
      item => item.id === 'event_ext_nact_shojo_manga'
    );
    assert.ok(shojo);
    const future = sampleDocuments().find(
      item => item.id === 'event_mc_tokyo_showcase'
    );
    assert.ok(future);
    const allDocs = sampleDocuments();
    const result = await searchExhibitions(
      exhibitionSearchFromCatalog(
        {
          q: '',
          city: 'all',
          dates: 'all',
          category: '',
          visitDate: '2026-12-29',
          visitMode: 'open_that_day',
        },
        VISIT_DAY,
        48
      ),
      {
        exhibitionSql: (async () => []) as never,
        embedQuery: async () => null,
        searchSql: async () => allDocs.map(doc => ({ ...doc, rank: 0 })),
      }
    );
    assert.equal(result.source, 'postgres');
    assert.equal(
      result.items.some(item => item.id === 'event_ext_nact_shojo_manga'),
      false
    );
    assert.equal(
      result.items.some(item => item.id === 'event_mc_tokyo_showcase'),
      false
    );
    assert.ok(result.items.length < allDocs.length);
  });

  it('ranks active Taipei/Tokyo catalog rows before ended legacy events', async () => {
    delete process.env.DATABASE_URL;
    const result = await searchExhibitions({
      keyword: '',
      dateMode: 'all',
      now: new Date('2027-01-15T00:00:00.000Z'),
      limit: 48,
    });
    assert.equal(result.source, 'sample');
    assert.ok(result.items.length >= 3);
    const first = result.items[0]?.id;
    assert.notEqual(first, 'event_summer');
    const summerIndex = result.items.findIndex(
      item => item.id === 'event_summer'
    );
    if (summerIndex >= 0) {
      const firstFeatured = result.items.findIndex(
        item =>
          item.endDate >= new Date('2027-01-15T00:00:00.000Z') &&
          (item.region === 'TAIPEI' || item.region === 'TOKYO')
      );
      assert.ok(firstFeatured >= 0);
      assert.ok(summerIndex > firstFeatured);
    }
    assert.ok(
      result.items
        .slice(0, 5)
        .some(item => item.region === 'TAIPEI' || item.region === 'TOKYO')
    );
  });

  it('retries FTS-only when hybrid SQL fails', async () => {
    process.env.DATABASE_URL = 'postgresql://example/event_stack';
    const calls: Array<unknown> = [];
    const result = await searchExhibitions(
      { keyword: '攝影', now: NOW },
      {
        exhibitionSql: (async () => []) as never,
        embedQuery: async () => ({
          model: 'text-embedding-3-small',
          dimensions: 3,
          values: [0.1, 0.2, 0.3],
        }),
        searchSql: async (_input, _sqlFn, embedding) => {
          calls.push(embedding ?? null);
          if (embedding) throw new Error('vector extension missing');
          return [];
        },
      }
    );
    assert.equal(result.source, 'postgres');
    assert.equal(calls.length, 2);
    assert.equal(calls[1], null);
  });
});
