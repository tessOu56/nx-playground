import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { aiSearchCatalogProvenanceUrlForListingSource } from '@nx-playground/constants';

import { demoCopy } from '@/libs/i18n/demo-copy';

describe('exhibition data provenance (P1)', () => {
  const env = { NEXT_PUBLIC_AI_SEARCH_BASE_URL: 'https://asp.unit.test' };

  it('exposes localized link labels', () => {
    assert.equal(
      demoCopy('zh-TW').viewDataSourceFreshness,
      '查看資料來源與更新時間'
    );
    assert.equal(
      demoCopy('en').viewDataSourceFreshness,
      'View data source & freshness'
    );
  });

  it('builds ASP catalog-search URL only for verified museum listingSource', () => {
    const url = aiSearchCatalogProvenanceUrlForListingSource('nact-tokyo', env);
    assert.ok(url);
    assert.match(url!, /source=nx-playground/);
    assert.match(url!, /eventSource=nact-tokyo/);
    assert.match(url!, /scope=public/);
    assert.equal(
      aiSearchCatalogProvenanceUrlForListingSource('metalcraft', env),
      null
    );
  });
});