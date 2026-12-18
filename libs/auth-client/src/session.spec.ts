import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  clearBetterAuthSessionClientCache,
  fetchBetterAuthSession,
  hasOrganizerAccess,
  mapBetterAuthSession,
  signOutBetterAuth,
} from './session';

describe('mapBetterAuthSession', () => {
  it('maps id, optional email, and elevated roles', () => {
    expect(
      mapBetterAuthSession({
        user: {
          id: 'user_1',
          email: 'owner@example.com',
          name: 'Owner',
          roles: ['organizer'],
          lineId: 'U123',
        },
      })
    ).toEqual({
      id: 'user_1',
      email: 'owner@example.com',
      name: 'Owner',
      roles: ['organizer'],
      lineId: 'U123',
    });
  });

  it('returns null without a user id', () => {
    expect(mapBetterAuthSession({})).toBeNull();
  });

  it('does not treat an attendee as organizer', () => {
    const user = mapBetterAuthSession({
      user: { id: 'attendee', roles: [] },
    });
    expect(hasOrganizerAccess(user)).toBe(false);
  });
});

describe('fetchBetterAuthSession client cache', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearBetterAuthSessionClientCache();
  });

  it('reuses a recent session response for the same auth URL', async () => {
    let calls = 0;
    globalThis.fetch = vi.fn(async () => {
      calls += 1;
      return new Response(
        JSON.stringify({
          user: { id: 'user_1', roles: ['organizer'] },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch;

    const authUrl = 'http://localhost:3000';
    await fetchBetterAuthSession(authUrl);
    await fetchBetterAuthSession(authUrl);
    expect(calls).toBe(1);
  });

  it('clears cache on sign out', async () => {
    let calls = 0;
    globalThis.fetch = vi.fn(async input => {
      calls += 1;
      const url = String(input);
      if (url.endsWith('/api/auth/sign-out')) {
        return new Response(null, { status: 200 });
      }
      return new Response(
        JSON.stringify({
          user: { id: 'user_1', roles: ['organizer'] },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch;

    const authUrl = 'http://localhost:3000';
    await fetchBetterAuthSession(authUrl);
    await signOutBetterAuth(authUrl);
    await fetchBetterAuthSession(authUrl);
    expect(calls).toBe(3);
  });
});
