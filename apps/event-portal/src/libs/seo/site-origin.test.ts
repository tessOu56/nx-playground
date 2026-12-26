import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEPLOYMENT_URL_DEFAULTS } from '@nx-playground/constants';

import {
  absoluteLocaleUrl,
  absoluteUrl,
  localePath,
  resolveSiteOrigin,
} from './site-origin';

const PRODUCTION = DEPLOYMENT_URL_DEFAULTS.eventPortalWorker;

describe('resolveSiteOrigin', () => {
  it('falls back to the Cloudflare Workers production origin', () => {
    assert.equal(resolveSiteOrigin({}), PRODUCTION);
  });

  it('reads NEXT_PUBLIC_SITE_URL when it is a public origin', () => {
    assert.equal(
      resolveSiteOrigin({
        NEXT_PUBLIC_SITE_URL: 'https://exhibitions.example.com/',
      }),
      'https://exhibitions.example.com'
    );
  });

  it('never leaks localhost or loopback into canonical origin', () => {
    assert.equal(
      resolveSiteOrigin({ NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' }),
      PRODUCTION
    );
    assert.equal(
      resolveSiteOrigin({ NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3000' }),
      PRODUCTION
    );
    assert.equal(
      resolveSiteOrigin({ PORTAL_PUBLIC_URL: 'http://app.localhost:3000' }),
      PRODUCTION
    );
  });

  it('never leaks Vercel preview hosts into canonical origin', () => {
    assert.equal(
      resolveSiteOrigin({
        NEXT_PUBLIC_SITE_URL: 'https://nx-event-portal.vercel.app',
      }),
      PRODUCTION
    );
    assert.equal(
      resolveSiteOrigin({
        NEXT_PUBLIC_SITE_URL: 'https://nx-event-portal-git-main.vercel.app',
      }),
      PRODUCTION
    );
  });

  it('prefers NEXT_PUBLIC_SITE_URL over PORTAL_PUBLIC_URL', () => {
    assert.equal(
      resolveSiteOrigin({
        NEXT_PUBLIC_SITE_URL: 'https://canonical.example/',
        PORTAL_PUBLIC_URL: 'https://ignored.example/',
      }),
      'https://canonical.example'
    );
  });
});

describe('URL helpers', () => {
  it('builds locale-prefixed absolute URLs on the production origin', () => {
    assert.equal(localePath('zh-TW', ''), '/zh-TW');
    assert.equal(localePath('en', '/events'), '/en/events');
    assert.match(absoluteUrl('/og-image.png'), new RegExp(`${PRODUCTION}/og-image.png`));
    assert.equal(
      absoluteLocaleUrl('en', '/events'),
      `${PRODUCTION}/en/events`
    );
  });
});
