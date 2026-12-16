import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  catalogEmptyKind,
  catalogHref,
  catalogPath,
  catalogQueryString,
  commitSearchText,
  isCatalogHref,
  parseCatalogQuery,
  parseCityFilter,
  parseDateFilter,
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
    });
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
      }),
      'city=TAIPEI'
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
        { q: 'mori', city: 'TOKYO', dates: 'now', category: '' },
        { q: 'mori', city: 'TOKYO', dates: 'now', category: '' }
      ),
      true
    );
    assert.equal(isCatalogHref('zh-TW', '/zh-TW/events?q=mori&city=TOKYO'), true);
    assert.equal(isCatalogHref('zh-TW', '/zh-TW/events/event_ext_mori_mariko_sansan'), false);
    assert.equal(isCatalogHref('zh-TW', '//evil.example/zh-TW/events'), false);
  });

  it('picks empty-state kinds without inventing listings', () => {
    assert.equal(
      catalogEmptyKind({
        total: 0,
        filtered: 0,
        query: { q: '', city: 'all', dates: 'all', category: '' },
      }),
      'catalog'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 0,
        query: { q: '', city: 'TOKYO', dates: 'all', category: '' },
      }),
      'city'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 0,
        query: { q: '', city: 'all', dates: 'past', category: '' },
      }),
      'ended'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 0,
        query: { q: 'zzz', city: 'TAIPEI', dates: 'all', category: '' },
      }),
      'search'
    );
    assert.equal(
      catalogEmptyKind({
        total: 4,
        filtered: 2,
        query: { q: '', city: 'TOKYO', dates: 'all', category: '' },
      }),
      null
    );
  });
});
