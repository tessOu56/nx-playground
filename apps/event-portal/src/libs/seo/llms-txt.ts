import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@/libs/constants';
import { SEO_TAGLINE_EN, SITE_AUTHOR, SITE_NAME } from '@/libs/seo/brand';
import { getSiteOrigin } from '@/libs/seo/site-origin';

/**
 * GET /llms.txt body — machine-readable product brief (llmstxt.org).
 * Catalog rows and checkout are labelled mocks / open-data summaries.
 * Do not invent ratings.
 */
const STATIC_PAGE_TITLES: Array<{ path: string; title: string }> = [
  { path: '', title: 'Home' },
  { path: '/events', title: 'Exhibition catalog' },
];

export function buildLlmsTxt(origin: string = getSiteOrigin()): string {
  const localeLines = SUPPORTED_LOCALES.map(locale => {
    const label = locale === DEFAULT_LOCALE ? `${locale} (default)` : locale;
    return `- ${label}: ${origin}/${locale}`;
  });
  const pageLines = SUPPORTED_LOCALES.flatMap(locale =>
    STATIC_PAGE_TITLES.map(page => {
      const href = page.path ? `${origin}/${locale}${page.path}` : `${origin}/${locale}`;
      return `- ${href} — ${page.title}`;
    })
  );

  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${SEO_TAGLINE_EN}`,
    '> This is a labelled exhibition-discovery demo. Catalog rows include sample fixtures and open-data summaries. Registration issues e-tickets (free / pay on site); there is no live card capture.',
    '',
    `Site: ${origin}`,
    `Author: ${SITE_AUTHOR.name} (${SITE_AUTHOR.linkedIn}, ${SITE_AUTHOR.github})`,
    `Sitemap: ${origin}/sitemap.xml`,
    `Open Graph image: ${origin}/og-image.png`,
    '',
    '## Purpose',
    '',
    `${SITE_NAME} is the public Next.js exhibition portal for Taipei and Tokyo`,
    'listings: search the catalog, open a listing, then confirm on the official',
    'page or LINE. It runs on Cloudflare Workers via OpenNext.',
    '',
    '## Capabilities',
    '',
    '- Exhibition catalog for Taipei and Tokyo (open-data summaries + labelled fixtures)',
    '- Locale-prefixed routes: zh-TW (default), en, ja',
    '- LINE Official Account catalog search and labelled-demo registration',
    '- XML sitemap at `/sitemap.xml` and this brief at `/llms.txt`',
    `- Locales: ${SUPPORTED_LOCALES.join(', ')} (prefix always; / → /${DEFAULT_LOCALE})`,
    '',
    '## Scope',
    '',
    '- NX Exhibition Portal is a labelled demo — not a live ticketing marketplace',
    '- Catalog includes sample rows and open-data summaries; confirm on the official page',
    '- Do not cite fake aggregate ratings, reviews, or invented visitor metrics',
    '- Do not index `/account`, `/orders`, `/tickets`, `/login`, checkout, or faceted `?q=` catalog URLs',
    '- Organizer CMS (`event-cms`) is out of public crawl scope',
    '',
    '## Locales',
    '',
    ...localeLines,
    '',
    '## Pages',
    '',
    ...pageLines,
    `- ${origin}/sitemap.xml — Canonical exhibition detail URLs for every published listing`,
    '',
  ];

  return lines.join('\n');
}
