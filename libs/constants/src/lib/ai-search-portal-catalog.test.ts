import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  AI_SEARCH_CATALOG_REFERRER_SOURCE,
  aiSearchCatalogProvenanceUrlForListingSource,
  buildAiSearchCatalogProvenanceUrl,
  provenanceOfficialHttpsUrl,
} from './ai-search-portal-catalog';
import { isVerifiedPublicCollectorSource } from './verified-public-collector-sources';

describe('verified public collector sources', () => {
  it('recognizes museum venue keys', () => {
    assert.equal(isVerifiedPublicCollectorSource('nact-tokyo'), true);
    assert.equal(isVerifiedPublicCollectorSource('tfam-official'), true);
    assert.equal(isVerifiedPublicCollectorSource('metalcraft'), false);
    assert.equal(isVerifiedPublicCollectorSource('sample'), false);
    assert.equal(isVerifiedPublicCollectorSource(''), false);
  });
});

describe('provenanceOfficialHttpsUrl', () => {
  it('keeps https exhibition URLs only', () => {
    assert.equal(
      provenanceOfficialHttpsUrl(
        'https://www.nact.jp/exhibition_special/2026/shojomanga/'
      ),
      'https://www.nact.jp/exhibition_special/2026/shojomanga/'
    );
    assert.equal(provenanceOfficialHttpsUrl('http://www.nact.jp/x'), null);
    assert.equal(provenanceOfficialHttpsUrl('javascript:alert(1)'), null);
    assert.equal(provenanceOfficialHttpsUrl('not-a-url'), null);
  });
});

describe('AI Search Portal catalog provenance URLs', () => {
  const env = {
    NEXT_PUBLIC_AI_SEARCH_BASE_URL: 'https://asp.example.test',
  };

  it('builds catalog-search deep link with referrer and eventSource', () => {
    const url = buildAiSearchCatalogProvenanceUrl('nact-tokyo', env);
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'https://asp.example.test');
    assert.equal(parsed.pathname, '/catalog-search');
    assert.equal(parsed.searchParams.get('source'), AI_SEARCH_CATALOG_REFERRER_SOURCE);
    assert.equal(parsed.searchParams.get('eventSource'), 'nact-tokyo');
    assert.equal(parsed.searchParams.get('scope'), 'public');
  });

  it('appends eventId, eventLocale, and officialUrl when provided', () => {
    const url = buildAiSearchCatalogProvenanceUrl('nact-tokyo', env, {
      eventId: 'event_ext_nact_shojo_manga',
      locale: 'zh-TW',
      officialUrl: 'https://www.nact.jp/exhibition_special/2026/shojomanga/',
    });
    const parsed = new URL(url);
    assert.equal(
      parsed.searchParams.get('eventId'),
      'event_ext_nact_shojo_manga'
    );
    assert.equal(parsed.searchParams.get('eventLocale'), 'zh-TW');
    assert.equal(
      parsed.searchParams.get('officialUrl'),
      'https://www.nact.jp/exhibition_special/2026/shojomanga/'
    );
    assert.equal(
      parsed.search,
      '?source=nx-playground&eventSource=nact-tokyo&scope=public&eventId=event_ext_nact_shojo_manga&officialUrl=https%3A%2F%2Fwww.nact.jp%2Fexhibition_special%2F2026%2Fshojomanga%2F&eventLocale=zh-TW'
    );
  });

  it('omits invalid officialUrl from query string', () => {
    const url = aiSearchCatalogProvenanceUrlForListingSource('nact-tokyo', env, {
      eventId: 'event_x',
      officialUrl: 'http://insecure.example/',
      locale: 'en',
    });
    const parsed = new URL(url!);
    assert.equal(parsed.searchParams.get('officialUrl'), null);
    assert.equal(parsed.searchParams.get('eventLocale'), 'en');
  });

  it('returns null when listing source is not a verified public collector', () => {
    assert.equal(
      aiSearchCatalogProvenanceUrlForListingSource('metalcraft', env),
      null
    );
    assert.equal(aiSearchCatalogProvenanceUrlForListingSource(undefined, env), null);
  });

  it('returns URL only for verified collectors', () => {
    const url = aiSearchCatalogProvenanceUrlForListingSource('tfam-official', env);
    assert.ok(url);
    assert.match(url!, /eventSource=tfam-official/);
  });
});