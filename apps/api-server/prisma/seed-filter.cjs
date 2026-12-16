'use strict';

/** Curated prod Neon demo (ep-broad-moon). */
const PROD_DEMO_ALWAYS_IDS = new Set([
  'event_mc_anvil_open',
  'event_mc_tokyo_showcase',
  'event_mc_ticket_tbd',
  'event_nestjs',
  'event_summer',
]);

function isProdDemoSeed(env = process.env) {
  return env.SEED_MODE === 'prod-demo';
}

function isPublishedExternalCatalogEvent(event) {
  if (event.status !== 'published') return false;
  if (typeof event.id === 'string' && event.id.startsWith('event_ext_')) {
    return true;
  }
  const sourceUrl = event.sourceUrl;
  return typeof sourceUrl === 'string' && sourceUrl.trim().length > 0;
}

function includeEventForSeed(event, options = {}) {
  const prodDemo =
    options.prodDemo !== undefined
      ? options.prodDemo
      : isProdDemoSeed(options.env);
  if (!prodDemo) return true;
  if (PROD_DEMO_ALWAYS_IDS.has(event.id)) return true;
  if (event.source === 'metalcraft' && event.status === 'published') {
    return true;
  }
  if (event.source === 'sample' && event.status === 'published') {
    return true;
  }
  if (isPublishedExternalCatalogEvent(event)) return true;
  return false;
}

module.exports = {
  PROD_DEMO_ALWAYS_IDS,
  isProdDemoSeed,
  isPublishedExternalCatalogEvent,
  includeEventForSeed,
};