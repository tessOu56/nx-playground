import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { GET } from './route';

describe('GET /api/exhibitions/search', () => {
  const previous = process.env.DATABASE_URL;
  const previousLimit = process.env.EXHIBITION_SEARCH_RATE_LIMIT;

  afterEach(() => {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
    if (previousLimit === undefined) delete process.env.EXHIBITION_SEARCH_RATE_LIMIT;
    else process.env.EXHIBITION_SEARCH_RATE_LIMIT = previousLimit;
  });

  it('returns sample hits for a keyword when DATABASE_URL is unset', async () => {
    process.env.EXHIBITION_SEARCH_RATE_LIMIT = '0';
    delete process.env.DATABASE_URL;
    const response = await GET(
      new Request('http://localhost/api/exhibitions/search?q=anvil&city=TAIPEI')
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      source: string;
      items: Array<{ id: string; rank: number }>;
    };
    assert.equal(body.source, 'sample');
    assert.equal(body.items[0]?.id, 'event_mc_anvil_open');
    assert.ok((body.items[0]?.rank ?? 0) > 0);
  });

  it('filters visitDate=2026-12-29 open_that_day on GET', async () => {
    process.env.EXHIBITION_SEARCH_RATE_LIMIT = '0';
    delete process.env.DATABASE_URL;
    const unfiltered = await GET(
      new Request('http://localhost/api/exhibitions/search?limit=48')
    );
    const filtered = await GET(
      new Request(
        'http://localhost/api/exhibitions/search?limit=48&visitDate=2026-12-29&visitMode=open_that_day'
      )
    );
    assert.equal(filtered.status, 200);
    const allBody = (await unfiltered.json()) as { total: number };
    const body = (await filtered.json()) as {
      source: string;
      total: number;
      items: Array<{ id: string }>;
    };
    assert.equal(body.source, 'sample');
    assert.ok(body.total < allBody.total);
    assert.equal(
      body.items.some(item => item.id === 'event_ext_nact_shojo_manga'),
      false
    );
    assert.equal(
      body.items.some(item => item.id.startsWith('event_mc_tokyo')),
      false
    );
  });

  it('rejects oversized query strings', async () => {
    process.env.EXHIBITION_SEARCH_RATE_LIMIT = '0';
    const response = await GET(
      new Request(`http://localhost/api/exhibitions/search?q=${'a'.repeat(3000)}`)
    );
    assert.equal(response.status, 414);
  });
});
