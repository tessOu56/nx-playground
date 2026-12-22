import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEPLOYMENT_URL_DEFAULTS,
  exampleStorefrontPlinthLotUrl,
  normalizeDeploymentOrigin,
  resolveAiSearchBaseUrl,
  resolveApiBaseUrl,
  resolveEventPortalBaseUrl,
  resolveStorefrontBaseUrl,
} from './deployment-urls';

describe('deployment URL resolver', () => {
  it('normalizes trailing slashes', () => {
    assert.equal(
      normalizeDeploymentOrigin('https://nx-event-portal.vercel.app/'),
      'https://nx-event-portal.vercel.app'
    );
    assert.equal(normalizeDeploymentOrigin('https://example.com///'), 'https://example.com');
    assert.equal(normalizeDeploymentOrigin('https://example.com'), 'https://example.com');
  });

  it('prefers env overrides for event portal', () => {
    assert.equal(
      resolveEventPortalBaseUrl({
        NEXT_PUBLIC_EVENT_PORTAL_BASE_URL: 'https://custom.portal.example/',
      }),
      'https://custom.portal.example'
    );
    assert.equal(
      resolveEventPortalBaseUrl({
        PORTAL_PUBLIC_URL: 'https://from-portal-public/',
        NEXT_PUBLIC_SITE_URL: 'https://ignored/',
      }),
      'https://from-portal-public'
    );
  });

  it('falls back to Hobby default when env is empty', () => {
    assert.equal(resolveEventPortalBaseUrl({}), DEPLOYMENT_URL_DEFAULTS.eventPortal);
    assert.equal(resolveApiBaseUrl({}), DEPLOYMENT_URL_DEFAULTS.localApi);
    assert.equal(resolveStorefrontBaseUrl({}), DEPLOYMENT_URL_DEFAULTS.storefront);
    assert.equal(resolveAiSearchBaseUrl({}), DEPLOYMENT_URL_DEFAULTS.aiSearch);
  });

  it('has event portal worker URL defined', () => {
    assert.equal(
      DEPLOYMENT_URL_DEFAULTS.eventPortalWorker,
      'https://nx.tess-portfolio.workers.dev'
    );
  });

  it('builds storefront lot example from env-backed base', () => {
    assert.equal(
      exampleStorefrontPlinthLotUrl({
        NEXT_PUBLIC_STOREFRONT_BASE_URL: 'https://shop.example/',
      }),
      'https://shop.example/en/lots/lot-1'
    );
  });
});