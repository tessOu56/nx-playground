import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  AI_SEARCH_CATALOG_REFERRER_SOURCE,
  aiSearchCatalogProvenanceUrlForListingSource,
  buildAiSearchCatalogProvenanceUrl,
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