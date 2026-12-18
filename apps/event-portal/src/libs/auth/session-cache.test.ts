import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PORTAL_BETTER_AUTH_COOKIE_CACHE } from './session-cache';

describe('PORTAL_BETTER_AUTH_COOKIE_CACHE', () => {
  it('enables short-lived signed session payload cache', () => {
    assert.equal(PORTAL_BETTER_AUTH_COOKIE_CACHE.enabled, true);
    assert.equal(PORTAL_BETTER_AUTH_COOKIE_CACHE.maxAge, 300);
  });
});