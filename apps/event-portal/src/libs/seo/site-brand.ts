/** User-facing Metalcraft / Plinth identity (not the nx-playground repo name). */

import { resolveEventPortalBaseUrl } from '@nx-playground/constants';

export const PORTAL_PUBLIC_ORIGIN = resolveEventPortalBaseUrl(
  typeof process !== 'undefined' ? process.env : undefined
);

export const PORTAL_BRAND = {
  short: 'Metalcraft · Plinth',
  titleZh: 'Metalcraft 活動 · Plinth — 台北與東京展覽',
  titleEn: 'Metalcraft Events · Plinth — exhibitions in Taipei and Tokyo',
  titleJa: 'Metalcraft 活動 · Plinth — 台北と東京の展覧会',
  descriptionZh:
    '搜尋台北與東京的展覽，打開詳情後到官方頁面或 LINE 確認。目錄含樣本列與開放資料摘要。',
  descriptionEn:
    'Search exhibitions in Taipei and Tokyo, then confirm on the official page or LINE. The catalog includes sample rows and open-data summaries.',
  descriptionJa:
    '台北と東京の展覧会を探し、公式ページか LINE で確認します。カタログにはサンプル行とオープンデータの要約があります。',
  orgName: 'Metalcraft · Plinth',
  appNameZh: 'Metalcraft 活動 · Plinth',
  appNameEn: 'Metalcraft Events · Plinth',
} as const;

export function portalBrandTitle(locale: string | undefined): string {
  if (locale === 'en') return PORTAL_BRAND.titleEn;
  if (locale === 'ja') return PORTAL_BRAND.titleJa;
  return PORTAL_BRAND.titleZh;
}

export function portalBrandSuffix(locale: string | undefined): string {
  if (locale === 'en') return 'Metalcraft Events · Plinth';
  return 'Metalcraft 活動 · Plinth';
}