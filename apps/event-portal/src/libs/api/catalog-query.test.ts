import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CATALOG_QUERY_STORAGE_KEY,
  catalogEmptyKind,
  catalogHref,
  catalogPath,
  catalogQueryString,
  commitSearchText,
  isCatalogHref,
  parseCatalogQuery,
  parseCityFilter,
  parseDateFilter,
  readRememberedCatalogHref,
  rememberCatalogHref,
  sameCatalogQuery,
} from './catalog-query';

describe('catalog-query', () => {
  it('parses city, dates, and keyword from search params', () => {
    const query = parseCatalogQuery(
      new URLSearchParams('city=TOKYO&dates=now&q=mori')
    );
    assert.deepEqual(query, {
      q: 'mori',
      city: 'TOKYO',
      dates: 'now',
      category: '',
      visitDate: '',
      visitMode: '',
      admission: '',
    });
    const visit = parseCatalogQuery(
      new URLSearchParams(
        'visitDate=2026-12-30&visitMode=open_that_day&city=TOKYO'
      )
    );
    assert.equal(visit.visitDate, '2026-12-30');
    assert.equal(visit.visitMode, 'open_that_day');
    assert.equal(
      parseCatalogQuery(new URLSearchParams('admission=free')).admission,
      'free'
    );
    assert.equal(
      catalogQueryString({
        q: '',
        city: 'all',
        dates: 'all',
        category: '',
        visitDate: '',
        visitMode: '',
        admission: 'free',
      }),
      'admission=free'
    );
    assert.equal(parseCityFilter('narnia'), 'all');
    assert.equal(parseDateFilter(['past']), 'past');
    assert.equal(
      parseCatalogQuery({ get: (key: string) => (key === 'city' ? 'TAIPEI' : null) })
        .city,
      'TAIPEI'
    );
    const long = parseCatalogQuery(
      new URLSearchParams(`q=${'a'.repeat(200)}&category=${'b'.repeat(200)}`)
    );
    assert.equal(long.q.length, 80);
    assert.equal(long.category.length, 80);
  });

  it('serializes only active filters', () => {
    assert.equal(
      catalogQueryString({
        q: '',
        city: 'TAIPEI',
        dates: 'all',
        category: '',
        visitDate: '',
        visitMode: '',
      }),
      'city=TAIPEI'
    );
    assert.equal(
      catalogQueryString({
        q: '',
        city: 'all',
        dates: 'all',
        category: '',
        visitDate: '2026-12-30',
        visitMode: 'within_run',
      }),
      'visitDate=2026-12-30&visitMode=within_run'
    );
    assert.equal(catalogHref('zh-TW', { city: 'TOKYO' }), '/zh-TW/events?city=TOKYO');
    assert.equal(catalogHref('en'), '/en/events');
    assert.equal(catalogPath('ja'), '/ja/events');
    assert.equal(
      commitSearchText(`  mori  ${'x'.repeat(90)}`),
      `mori  ${'x'.repeat(74)}`
    );
    assert.equal(
      sameCatalogQuery(
        {
          q: 'mori',
          city: 'TOKYO',
          dates: 'now',
          category: '',
          visitDate: '',
          visitMode: '',
        },
        {
          q: 'mori',
          city: 'TOKYO',
          dates: 'now',
          category: '',
          visitDate: '',
          visitMode: '',
        }
      ),
      true
    );
    assert.equal(isCatalogHref('zh-TW', '/zh-TW/events?q=mori&city=TOKYO'), true);
    assert.equal(isCatalogHref('zh-TW', '/zh-TW/events/event_ext_mori_mariko_sansan'), false);
    assert.equal(isCatalogHref('zh-TW', '//evil.example/zh-TW/events'), false);
  });

  it('restores the remembered catalog query after the locale changes', () => {
    const memory = new Map<string, string>();
    const previous = globalThis.sessionStorage;
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memory.set(key, value);
        },
      },
    });
    try {
      rememberCatalogHref(
        'zh-TW',
        '/zh-TW/events?city=TOKYO&visitDate=2026-12-29&visitMode=within_run'
      );
      assert.equal(
        memory.get(CATALOG_QUERY_STORAGE_KEY),
        'city=TOKYO&visitDate=2026-12-29&visitMode=within_run'
      );
      assert.equal(
        readRememberedCatalogHref('en', '/en/events'),
        '/en/events?city=TOKYO&visitDate=2026-12-29&visitMode=within_run'
      );
      rememberCatalogHref('en', '/en/events');
      assert.equal(readRememberedCatalogHref('zh-TW', '/zh-TW/events'), '/zh-TW/events');
    } finally {
      Object.defineProperty(globalThis, 'sessionStorage', {
        configurable: true,
        value: previous,
      });
    }
  });

  it('uses visit-open empty state when open_that_day filters everything', () => {
    assert.equal(
      catalogEmptyKind({
        total: 20,
        filtered: 0,
        query: {
          q: '',
          city: 'all',
          dates: 'all',
          category: '',
          visitDate: '2026-12-29',
          visitMode: 'open_that_day',
        },
      }),
      'visitOpenThatDay'
    );
  });

  it('picks empty-state kinds without inventing listings', () => {
    assert.equal(
      catalogEmptyKind({
        total: 0,
        filtered: 0,
        query: {
          q: '',
          city: 'all',
          dates: 'all',
          category: '',
          visitDate: '',
          visitMode: '',
        },
      }),
      'catalog'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 0,
        query: {
          q: '',
          city: 'TOKYO',
          dates: 'all',
          category: '',
          visitDate: '',
          visitMode: '',
        },
      }),
      'city'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 0,
        query: {
          q: '',
          city: 'all',
          dates: 'past',
          category: '',
          visitDate: '',
          visitMode: '',
        },
      }),
      'ended'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 0,
        query: {
          q: 'zzz',
          city: 'TAIPEI',
          dates: 'all',
          category: '',
          visitDate: '',
          visitMode: '',
        },
      }),
      'search'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 2,
        query: {
          q: '',
          city: 'TOKYO',
          dates: 'all',
          category: '',
          visitDate: '',
          visitMode: '',
        },
      }),
      null
    );
  });
});
