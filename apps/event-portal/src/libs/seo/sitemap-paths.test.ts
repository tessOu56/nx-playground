import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEPLOYMENT_URL_DEFAULTS } from '@nx-playground/constants';

import {
  buildSitemapPaths,
  hreflangLanguages,
  listPublicCatalogEventIds,
  toAbsoluteUrl,
} from './sitemap-paths';

const PRODUCTION = DEPLOYMENT_URL_DEFAULTS.eventPortalWorker;

describe('sitemap paths', () => {
  it('lists only canonical public locale routes', () => {
    const paths = buildSitemapPaths();
    assert.ok(paths.some(item => item.locale === 'en' && item.path === ''));
    assert.ok(paths.some(item => item.locale === 'zh-TW' && item.path === '/events'));
    assert.ok(paths.some(item => item.locale === 'ja' && item.path === '/events'));
    assert.equal(
      paths.some(item => item.path.includes('/orders')),
      false
    );
    assert.equal(
      paths.some(item => item.path.includes('?')),
      false
    );
    assert.equal(
      paths.some(item => item.path.includes('/checkout')),
      false
    );
  });

  it('includes published catalog event ids without query strings', () => {
    const ids = listPublicCatalogEventIds();
    assert.ok(ids.length > 0);
    assert.ok(ids.every(id => !id.includes('?')));
    const sample = ids[0];
    assert.ok(
      buildSitemapPaths().some(
        item => item.path === `/events/${sample}` && item.locale === 'en'
      )
    );
  });

  it('builds hreflang alternates on the production origin', () => {
    const languages = hreflangLanguages(PRODUCTION, '/events');
    assert.equal(languages['x-default'], `${PRODUCTION}/zh-TW/events`);
    assert.equal(languages.en, `${PRODUCTION}/en/events`);
    assert.equal(
      toAbsoluteUrl(PRODUCTION, 'ja', ''),
      `${PRODUCTION}/ja`
    );
  });
});
