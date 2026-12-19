import { demoCopy } from '../i18n/demo-copy';

const CATEGORY_KEYS: Record<string, keyof ReturnType<typeof demoCopy>['category']> = {
  展覽: 'exhibition',
  展覧会: 'exhibition',
  Exhibition: 'exhibition',
  工作坊: 'workshop',
  Workshop: 'workshop',
  講座: 'talk',
  Talk: 'talk',
  市集: 'market',
  Market: 'market',
  珠寶金工: 'jewelry',
  預展: 'preview',
  後端: 'backend',
  社群: 'community',
  戶外: 'outdoor',
  工程: 'engineering',
  工藝: 'craft',
  設計: 'design',
  沉浸體驗: 'immersive',
  公共藝術: 'publicArt',
  導覽: 'tour',
};

export function catalogCategoryKey(category: string): string {
  if (!category) return '';
  return CATEGORY_KEYS[category] ?? category;
}

export function catalogCategoryAliases(category: string): string[] {
  const key = catalogCategoryKey(category);
  if (!key) return [];
  const aliases = Object.entries(CATEGORY_KEYS)
    .filter(([, value]) => value === key)
    .map(([raw]) => raw);
  return [...new Set([category, key, ...aliases])];
}

export function catalogCategoryLabel(category: string, locale: string): string {
  const key = catalogCategoryKey(category);
  const labels = demoCopy(locale).category;
  if (key in labels) return labels[key as keyof typeof labels];
  return category;
}
