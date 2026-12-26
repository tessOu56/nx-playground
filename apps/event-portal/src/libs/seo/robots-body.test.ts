import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEPLOYMENT_URL_DEFAULTS } from '@nx-playground/constants';

import { buildRobotsTxt } from './robots-body';

const PRODUCTION = DEPLOYMENT_URL_DEFAULTS.eventPortalWorker;

describe('buildRobotsTxt', () => {
  it('allows search and answer crawlers on public HTML', () => {
    const body = buildRobotsTxt(PRODUCTION);
    assert.match(body, /User-agent: \*/);
    assert.match(body, /User-agent: OAI-SearchBot/);
    assert.match(body, /User-agent: ChatGPT-User/);
    assert.match(body, /User-agent: PerplexityBot/);
    assert.match(body, /User-agent: Claude-SearchBot/);
    assert.match(body, /User-agent: LinkedInBot/);
    assert.match(body, /User-agent: Twitterbot/);
    assert.match(body, /Allow: \//);
    assert.match(body, /Disallow: \/zh-TW\/orders/);
    assert.match(body, /Disallow: \/en\/tickets/);
    assert.match(body, /Disallow: \/zh-TW\/events\?/);
  });

  it('blocks training crawlers except discovery files', () => {
    const body = buildRobotsTxt(PRODUCTION);
    const gpt = body.slice(body.indexOf('User-agent: GPTBot'));
    const section = gpt.slice(0, gpt.indexOf('User-agent: CCBot'));
    assert.match(section, /Disallow: \//);
    assert.match(section, /Allow: \/llms\.txt/);
    assert.match(section, /Allow: \/robots\.txt/);
    assert.match(section, /Allow: \/sitemap\.xml/);
    assert.match(section, /Allow: \/og-image\.png/);
    assert.match(body, /User-agent: Bytespider/);
    assert.match(body, /User-agent: ClaudeBot/);
  });

  it('points Sitemap at the production origin', () => {
    const body = buildRobotsTxt();
    assert.match(body, new RegExp(`Sitemap: ${PRODUCTION}/sitemap.xml`));
    assert.doesNotMatch(body, /localhost/);
    assert.doesNotMatch(body, /vercel\.app/);
  });
});
