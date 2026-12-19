import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  catalogCategoryAliases,
  catalogCategoryKey,
  catalogCategoryLabel,
} from './category-label';

describe('catalog category labels', () => {
  it('translates source category text for English and Japanese', () => {
    assert.equal(catalogCategoryLabel('展覧会', 'en'), 'Exhibition');
    assert.equal(catalogCategoryLabel('工作坊', 'en'), 'Workshop');
    assert.equal(catalogCategoryLabel('工作坊', 'ja'), 'ワークショップ');
    assert.equal(catalogCategoryLabel('展覽', 'zh-TW'), '展覽');
    assert.equal(catalogCategoryLabel('exhibition', 'en'), 'Exhibition');
  });

  it('treats Chinese and Japanese exhibition labels as one category', () => {
    assert.equal(catalogCategoryKey('展覧会'), 'exhibition');
    assert.equal(catalogCategoryKey('展覽'), 'exhibition');
    assert.equal(catalogCategoryAliases('exhibition').includes('展覧会'), true);
    assert.equal(catalogCategoryAliases('exhibition').includes('展覽'), true);
  });
});
