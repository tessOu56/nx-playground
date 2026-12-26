import { SUPPORTED_LOCALES } from '@/libs/constants';
import { getSiteOrigin } from '@/libs/seo/site-origin';

/** Training / bulk scrapers — use /llms.txt instead of HTML. */
export const TRAINING_CRAWLER_AGENTS = [
  'GPTBot',
  'CCBot',
  'Bytespider',
  'ClaudeBot',
  'Amazonbot',
  'anthropic-ai',
] as const;

/** Answer-engine search / user-fetch crawlers (AEO). */
export const ANSWER_ENGINE_AGENTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
] as const;

/** Link-preview fetchers — must receive SSR OG tags and /og-image.png. */
export const SOCIAL_PREVIEW_AGENTS = ['LinkedInBot', 'Twitterbot'] as const;

const PRIVATE_SEGMENTS = [
  '/account',
  '/account/',
  '/login',
  '/login/',
  '/orders',
  '/orders/',
  '/tickets',
  '/tickets/',
  '/vendors',
  '/vendors/',
  '/feedback',
  '/feedback/',
  '/staff',
  '/debug',
  '/my-registrations',
  '/payment/',
] as const;

function privateDisallows(): string[] {
  const lines = ['/api/'];
  for (const locale of SUPPORTED_LOCALES) {
    for (const segment of PRIVATE_SEGMENTS) {
      lines.push(`/${locale}${segment}`);
    }
    lines.push(`/${locale}/events?`);
    lines.push(`/${locale}/events/*/checkout`);
    lines.push(`/${locale}/orders/*/tickets/*/check-in`);
    lines.push(`/${locale}/orders/*/items/*/registration`);
  }
  return lines;
}

function agentSection(agents: readonly string[], body: string): string {
  return agents.map(agent => `User-agent: ${agent}\n${body}`).join('\n');
}

function publicRules(): string {
  const disallow = privateDisallows()
    .map(path => `Disallow: ${path}`)
    .join('\n');
  return `Allow: /
Allow: /og-image.png
Allow: /llms.txt
Allow: /sitemap.xml
Allow: /robots.txt
${disallow}
`;
}

/**
 * robots.txt for search engines, social preview bots, and AI answer crawlers.
 * Training crawlers are pointed at /llms.txt rather than bulk HTML.
 */
export function buildRobotsTxt(origin: string = getSiteOrigin()): string {
  const sitemapUrl = `${origin}/sitemap.xml`;
  const rules = publicRules();
  return `User-agent: *
${rules}
${agentSection(ANSWER_ENGINE_AGENTS, rules)}
${agentSection(SOCIAL_PREVIEW_AGENTS, rules)}
${agentSection(
  TRAINING_CRAWLER_AGENTS,
  `Disallow: /\nAllow: /llms.txt\nAllow: /robots.txt\nAllow: /sitemap.xml\nAllow: /og-image.png\n`
)}
# Path list: ${origin}/llms.txt
Sitemap: ${sitemapUrl}
`;
}
