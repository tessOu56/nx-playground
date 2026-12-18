import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CACHE_POLICY,
  cacheControlHeader,
  jsonResponseHeaders,
} from './cache-control';

describe('cache-control helpers', () => {
  it('exposes catalog SWR policy', () => {
    assert.match(
      cacheControlHeader(CACHE_POLICY.PUBLIC_CATALOG),
      /max-age=60/
    );
    assert.match(
      cacheControlHeader(CACHE_POLICY.PUBLIC_CATALOG),
      /stale-while-revalidate=300/
    );
  });

  it('defaults json headers to no-store', () => {
    const headers = jsonResponseHeaders();
    assert.equal(headers['cache-control'], 'no-store');
  });
});