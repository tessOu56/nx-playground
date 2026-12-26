import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEPLOYMENT_URL_DEFAULTS } from '@nx-playground/constants';

import { SITE_NAME } from './brand';
import {
  FACETED_ROBOTS,
  PRIVATE_ROBOTS,
  hasNonEmptyQuery,
  ogLocale,
  portalMetadata,
  titledPage,
} from './metadata';

const PRODUCTION = DEPLOYMENT_URL_DEFAULTS.eventPortalWorker;

describe('portalMetadata', () => {
  it('emits canonical, hreflang, Open Graph, and Twitter on the production origin', () => {
    const meta = portalMetadata({
      locale: 'en',
      path: '/events',
      title: 'Exhibitions',
      description: 'Taipei and Tokyo listings',
    });

    assert.equal(meta.alternates?.canonical, `${PRODUCTION}/en/events`);
    const languages = meta.alternates?.languages as Record<string, string>;
    assert.equal(languages['x-default'], `${PRODUCTION}/zh-TW/events`);
    assert.equal(languages.en, `${PRODUCTION}/en/events`);
    assert.equal(languages['zh-TW'], `${PRODUCTION}/zh-TW/events`);
    assert.equal(languages.ja, `${PRODUCTION}/ja/events`);

    const og = meta.openGraph;
    assert.ok(og);
    assert.equal(og.type, 'website');
    assert.equal(og.siteName, SITE_NAME);
    assert.equal(og.title, 'Exhibitions');
    assert.equal(og.description, 'Taipei and Tokyo listings');
    assert.equal(og.url, `${PRODUCTION}/en/events`);
    assert.equal(og.locale, 'en_US');
    const images = og.images;
    assert.ok(Array.isArray(images) && images.length >= 1);
    const primary = images[0] as {
      url: string;
      width: number;
      height: number;
      type?: string;
    };
    assert.equal(primary.url, `${PRODUCTION}/og-image.png`);
    assert.equal(primary.width, 1200);
    assert.equal(primary.height, 630);
    assert.equal(primary.type, 'image/png');

    const twitter = meta.twitter;
    assert.ok(twitter);
    assert.equal(twitter.card, 'summary_large_image');
    assert.doesNotMatch(JSON.stringify(meta), /localhost/);
    assert.doesNotMatch(JSON.stringify(meta), /vercel\.app/);
  });

  it('maps zh-TW and ja Open Graph locales', () => {
    assert.equal(ogLocale('zh-TW'), 'zh_TW');
    assert.equal(ogLocale('ja'), 'ja_JP');
    assert.equal(ogLocale('nope'), 'zh_TW');
  });

  it('marks private and faceted routes', () => {
    const privateMeta = portalMetadata({
      locale: 'zh-TW',
      path: '/orders',
      title: 'Tickets',
      description: 'Wallet',
      robots: PRIVATE_ROBOTS,
    });
    assert.deepEqual(privateMeta.robots, { index: false, follow: false });

    assert.equal(hasNonEmptyQuery({ q: 'taipei' }), true);
    assert.equal(hasNonEmptyQuery({ q: '' }), false);
    assert.deepEqual(FACETED_ROBOTS, { index: false, follow: true });
  });

  it('builds titled pages without duplicating the site name', () => {
    assert.equal(titledPage(SITE_NAME, SITE_NAME), SITE_NAME);
    assert.equal(
      titledPage(SITE_NAME, 'Exhibitions'),
      `Exhibitions · ${SITE_NAME}`
    );
  });
});
