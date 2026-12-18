import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GET } from './route';

describe('/api/health', () => {
  it('returns health JSON with short public cache', async () => {
    const response = await GET();
    assert.equal(response.status, 200);
    const cacheControl = response.headers.get('cache-control');
    assert.ok(cacheControl);
    assert.match(cacheControl, /max-age=15/);
    assert.match(cacheControl, /stale-while-revalidate=60/);
    const body = (await response.json()) as { status: string; service: string };
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'event-portal');
  });
});