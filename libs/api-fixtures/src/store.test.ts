import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import Ajv from 'ajv';

import {
  EventStackStore,
  createEventSchema,
  eventRecordSchema,
  loadFixtureEvents,
} from './index';

const ajv = new Ajv({ allErrors: true, strict: false });

describe('event-stack fixtures', () => {
  it('seed events match the Nest event-stack schema', () => {
    const validate = ajv.compile(eventRecordSchema);
    for (const event of loadFixtureEvents()) {
      assert.equal(validate(event), true, ajv.errorsText(validate.errors));
    }
  });

  it('createEvent payload is accepted then visible on GET', () => {
    const store = new EventStackStore();
    const validateCreate = ajv.compile(createEventSchema);
    const payload = {
      title: 'CMS created event',
      description: 'From fixture store test',
      location: '台北',
      startDate: '2026-10-01T10:00:00.000Z',
      endDate: '2026-10-01T12:00:00.000Z',
      status: 'published',
      data: {
        speakers: [{ name: '測試講者', title: '工程師', bio: '一句介紹' }],
        venue: { mapQuery: '台北', transport: '捷運' },
        sessions: [],
        faq: [],
        content: [],
      },
    };
    assert.equal(validateCreate(payload), true, ajv.errorsText(validateCreate.errors));
    const created = store.createEvent(payload);
    const listed = store.listEvents({ status: 'published', limit: 50 });
    assert.ok(listed.items.some(event => event.id === created.id));
    assert.deepEqual(store.getEvent(created.id)?.title, 'CMS created event');
    const speakers = store.getEvent(created.id)?.data?.speakers as
      | { name?: string }[]
      | undefined;
    assert.equal(speakers?.[0]?.name, '測試講者');
  });

  it('filters the catalog by exhibition region', () => {
    const store = new EventStackStore();
    const tokyo = store.listEvents({ region: 'TOKYO', limit: 50 });
    assert.ok(tokyo.items.length >= 2);
    assert.ok(tokyo.items.every(event => event.region === 'TOKYO'));
    assert.ok(tokyo.items.some(event => event.id === 'event_ext_nact_shojo_manga'));
    const taipei = store.listEvents({ region: 'TAIPEI', status: 'published', limit: 50 });
    assert.ok(taipei.items.some(event => event.id === 'event_ext_tfam_ispy_love'));
    assert.ok(taipei.items.every(event => event.region === 'TAIPEI'));
  });

  it('external exhibitions merge venue visitSchedule when templates exist', () => {
    const external = loadFixtureEvents().filter(event =>
      event.id.startsWith('event_ext_')
    );
    assert.ok(external.length >= 20);
    for (const event of external) {
      const data = event.data as {
        kind?: string;
        summaryOnly?: boolean;
        visitSchedule?: { hoursConfirmed?: boolean };
      };
      assert.equal(data.kind, 'exhibition');
      assert.ok(event.sourceUrl);
      assert.notEqual(event.source, 'sample');
    }
    const tfam = external.find(event => event.id === 'event_ext_tfam_ispy_love');
    assert.equal(
      (tfam?.data as { visitSchedule?: { hoursConfirmed: boolean } })
        ?.visitSchedule?.hoursConfirmed,
      true
    );
    assert.equal((tfam?.data as { summaryOnly?: boolean })?.summaryOnly, false);
  });

  it('published catalog events carry sessions and prices in data', () => {
    const forged = loadFixtureEvents().find(
      event => event.id === 'event_mc_forged_light'
    );
    const catalog = forged?.data as {
      sessions?: { tickets?: { price?: number }[] }[];
    };
    assert.ok(catalog?.sessions && catalog.sessions.length >= 1);
    assert.equal(catalog.sessions[0]?.tickets?.[0]?.price, 200);
    const catalogRich = forged?.data as { venue?: { mapQuery?: string } };
    assert.ok(catalogRich.venue?.mapQuery?.includes('南港'));
    const archived = loadFixtureEvents().find(
      event => event.id === 'event_archived'
    );
    assert.equal(archived?.status, 'cancelled');
    const draft = loadFixtureEvents().find(event => event.id === 'event_nx');
    assert.equal(draft?.status, 'draft');
  });
});
