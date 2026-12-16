'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { describe, it } = require('node:test');

const { includeEventForSeed } = require('./seed-filter.cjs');

const fixturesPath = resolve(
  __dirname,
  '../../../libs/api-fixtures/src/events.json'
);

describe('prod-demo seed filter', () => {
  it('selects 39 published catalog events from fixtures', () => {
    const { events } = JSON.parse(readFileSync(fixturesPath, 'utf8'));
    const selected = events.filter(event =>
      includeEventForSeed(event, { prodDemo: true })
    );
    assert.equal(selected.length, 39);
    assert.equal(
      selected.filter(event => event.id.startsWith('event_ext_')).length,
      25
    );
    assert.equal(
      selected.filter(event => event.id.startsWith('event_mc_')).length,
      12
    );
    assert.ok(selected.some(event => event.id === 'event_nestjs'));
    assert.ok(selected.some(event => event.id === 'event_summer'));
    assert.equal(
      selected.some(event => event.id === 'event_archived'),
      false
    );
    assert.equal(selected.some(event => event.id === 'event_nx'), false);
  });
});