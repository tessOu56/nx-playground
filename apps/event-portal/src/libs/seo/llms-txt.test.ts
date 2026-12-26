import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEPLOYMENT_URL_DEFAULTS } from '@nx-playground/constants';

import { SITE_NAME } from './brand';
import { buildLlmsTxt } from './llms-txt';

const PRODUCTION = DEPLOYMENT_URL_DEFAULTS.eventPortalWorker;

describe('buildLlmsTxt', () => {
  it('describes purpose, capabilities, scope, locales, and public routes', () => {
    const body = buildLlmsTxt(PRODUCTION);
    assert.match(body, new RegExp(`^# ${SITE_NAME}`, 'm'));
    assert.match(body, /^## Purpose/m);
    assert.match(body, /^## Capabilities/m);
    assert.match(body, /^## Scope/m);
    assert.match(body, /^## Locales/m);
    assert.match(body, /^## Pages/m);
    assert.match(body, /zh-TW \(default\): /);
    assert.match(body, new RegExp(`${PRODUCTION}/en/events`));
    assert.match(body, new RegExp(`${PRODUCTION}/zh-TW`));
    assert.doesNotMatch(body, /\/zh-TW\/orders/);
    assert.doesNotMatch(body, /\/en\/tickets/);
    assert.doesNotMatch(body, /\/checkout/);
    assert.doesNotMatch(body, /localhost/);
    assert.doesNotMatch(body, /aggregateRating/);
  });
});
