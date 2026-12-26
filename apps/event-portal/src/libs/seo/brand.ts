/** Public site identity for SEO, manifests, and AEO (not i18n UI copy). */

export const SITE_NAME = 'NX Exhibition Portal';

export const SITE_AUTHOR = {
  name: 'Tess Ou',
  linkedIn: 'https://www.linkedin.com/in/tess-ou-engineer/',
  github: 'https://github.com/tessOu56',
} as const;

export const OG_IMAGE_PATH = '/og-image.png';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_TYPE = 'image/png';

/** Favicon / portal tile: dark olive + terracotta (see `public/icon.svg`). */
export const OG_BG = '#1b2211';
export const OG_ACCENT = '#a85751';
export const OG_CREAM = '#f4f0e6';
export const OG_INK = '#13161b';

export const SEO_TAGLINE_EN =
  'Search exhibitions in Taipei and Tokyo, then confirm on the official page or LINE.';

export const SEO_TAGLINE_ZH =
  '搜尋台北與東京的展覽，打開詳情後到官方頁面或 LINE 確認。';

export const SEO_TAGLINE_JA =
  '台北と東京の展覧会を探し、公式ページか LINE で確認します。';

export const SITE_DESCRIPTION: Record<'zh-TW' | 'en' | 'ja', string> = {
  'zh-TW':
    '搜尋台北與東京的展覽，打開詳情後到官方頁面或 LINE 確認。目錄含樣本列與開放資料摘要。',
  en: 'Search exhibitions in Taipei and Tokyo, then confirm on the official page or LINE. The catalog includes sample rows and open-data summaries.',
  ja: '台北と東京の展覧会を探し、公式ページか LINE で確認します。カタログにはサンプル行とオープンデータの要約があります。',
};

export const SITE_TITLE: Record<'zh-TW' | 'en' | 'ja', string> = {
  'zh-TW': 'NX Exhibition Portal — 台北與東京展覽',
  en: 'NX Exhibition Portal — exhibitions in Taipei and Tokyo',
  ja: 'NX Exhibition Portal — 台北と東京の展覧会',
};
