import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatEventClosureInline } from '@nx-playground/api-fixtures';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  eventDisplayKind,
  eventDisplayLabel,
  parseEventDomainKind,
  sanitizeSourceUrl,
  toPortalEvent,
  toPortalEventDetail,
  toPublicCatalogEvents,
} from './event-stack-map';

describe('event-stack catalog map', () => {
  it('uses fixture sessions and prices instead of one free ticket', () => {
    const event = toPortalEvent({
      id: 'event_react19',
      title: 'React 19 技術分享會',
      description: 'demo',
      location: '台北',
      startDate: '2026-11-15T14:00:00.000Z',
      endDate: '2026-11-15T17:00:00.000Z',
      status: 'published',
      createdAt: '2026-08-20T00:00:00.000Z',
      updatedAt: '2026-08-20T00:00:00.000Z',
      data: {
        category: '前端',
        sessions: [
          {
            id: 's1',
            name: '下午場',
            date: '2026-11-15',
            time: '14:00',
            tickets: [
              {
                id: 't1',
                name: '一般票',
                price: 800,
                totalQuantity: 40,
                availableQuantity: 40,
                status: 'selling',
                saleEndTime: '2026-11-14T16:00:00.000Z',
              },
            ],
          },
        ],
      },
    });
    assert.equal(event.sessions.length, 1);
    assert.equal(event.sessions[0].name, '下午場');
    assert.equal(event.sessions[0].tickets[0].price, 800);
    assert.equal(event.price, 800);
    assert.equal(event.category, '前端');
  });

  it('labels completed and sale-ended events', () => {
    const catalogNow = new Date('2026-08-15T12:00:00.000Z');
    assert.equal(
      eventDisplayKind(
        {
          id: 'past',
          title: 'past',
          startDate: '2026-07-12T13:00:00.000Z',
          endDate: '2026-07-12T17:00:00.000Z',
          status: 'published',
          createdAt: '2026-08-20T00:00:00.000Z',
          updatedAt: '2026-08-20T00:00:00.000Z',
        },
        catalogNow
      ),
      'completed'
    );
    assert.equal(eventDisplayLabel('completed'), '已舉辦');
    assert.equal(
      eventDisplayKind(
        {
          id: 'closed',
          title: 'closed',
          startDate: '2026-12-01T09:00:00.000Z',
          endDate: '2026-12-01T16:00:00.000Z',
          status: 'published',
          createdAt: '2026-08-20T00:00:00.000Z',
          updatedAt: '2026-08-20T00:00:00.000Z',
          data: { saleEnd: '2026-08-01T16:00:00.000Z' },
        },
        catalogNow
      ),
      'sale_ended'
    );
    assert.equal(eventDisplayLabel('cancelled'), '已下架');
  });

  it('maps speakers, organizer, and venue extras onto the detail', () => {
    const detail = toPortalEventDetail({
      id: 'event_react19',
      title: 'React 19 技術分享會',
      description: 'demo',
      location: '台北市信義區松高路 1 號 12 樓',
      startDate: '2027-11-15T14:00:00.000Z',
      endDate: '2027-11-15T17:00:00.000Z',
      status: 'published',
      createdAt: '2026-08-20T00:00:00.000Z',
      updatedAt: '2026-08-20T00:00:00.000Z',
      data: {
        organizer: 'Event Stack 社群',
        speakers: [
          {
            name: '林可',
            title: '前端工程師',
            bio: '示範講者',
            avatarUrl: 'https://picsum.photos/seed/speaker-lin/256/256',
          },
        ],
        venue: {
          transport: '捷運市政府站',
          mapQuery: '台北市信義區松高路 1 號',
          lat: 25.03396,
          lng: 121.56447,
        },
        sessions: [
          {
            id: 's1',
            name: '下午場',
            date: '2027-11-15',
            time: '14:00',
            tickets: [{ id: 't1', name: '一般票', price: 800, availableQuantity: 12 }],
          },
        ],
      },
    });
    assert.equal(detail.organizerName, 'Event Stack 社群');
    assert.equal(detail.speakers[0]?.name, '林可');
    assert.equal(detail.venue.lat, 25.03396);
    assert.equal(detail.remainingSeats, 12);
    assert.equal(detail.content.length, 0);
    assert.equal(detail.faq.length, 0);
  });

  it('maps exhibition catalog fields and does not invent tickets', () => {
    const event = toPortalEvent({
      id: 'event_ext_tfam_ispy_love',
      title: '[Sample] TFAM — Contemporary Taiwan',
      description: 'Sample catalog data',
      location: '台北市中山區中山北路三段181號',
      startDate: '2026-10-04T01:00:00.000Z',
      endDate: '2026-12-27T10:00:00.000Z',
      status: 'published',
      createdAt: '2026-08-20T00:00:00.000Z',
      updatedAt: '2026-08-20T00:00:00.000Z',
      region: 'TAIPEI',
      timezone: 'Asia/Taipei',
      source: 'sample',
      sourceUrl: 'https://www.tfam.museum/',
      priceText: 'NT$30',
      data: {
        sample: true,
        kind: 'exhibition',
        category: '展覽',
        sessions: [],
      },
    });
    assert.equal(parseEventDomainKind('exhibition'), 'exhibition');
    assert.equal(event.domainKind, 'exhibition');
    assert.equal(event.region, 'TAIPEI');
    assert.equal(event.sourceUrl, 'https://www.tfam.museum/');
    assert.equal(event.priceText, 'NT$30');
    assert.equal(event.sample, true);
    assert.equal(event.sessions.length, 0);
    assert.equal(sanitizeSourceUrl('javascript:alert(1)'), undefined);
    assert.equal(sanitizeSourceUrl('http://evil.example/'), undefined);
    assert.equal(sanitizeSourceUrl('https://127.0.0.1/admin'), undefined);
  });

  it('does not render javascript or localhost images from catalog JSON', () => {
    const event = toPortalEvent({
      id: 'event_ext_tfam_ispy_love',
      title: 'TFAM',
      startDate: '2026-10-04T01:00:00.000Z',
      endDate: '2026-12-27T10:00:00.000Z',
      status: 'published',
      createdAt: '2026-08-20T00:00:00.000Z',
      updatedAt: '2026-08-20T00:00:00.000Z',
      sourceUrl: 'https://user:pass@evil.example/phish',
      data: {
        kind: 'exhibition',
        image: 'javascript:alert(1)',
      },
    });
    assert.equal(event.sourceUrl, undefined);
    assert.equal(event.image.startsWith('https://picsum.photos/'), true);
  });

  it('lists Metalcraft talks and exhibitions but drops sample rows and drafts', () => {
    const listed = toPublicCatalogEvents([
      {
        id: 'event_mc_forged_light',
        title: 'Forged Light — 金工年度主展',
        startDate: '2027-04-10T01:00:00.000Z',
        endDate: '2027-05-24T10:00:00.000Z',
        status: 'published',
        createdAt: '2026-08-20T00:00:00.000Z',
        updatedAt: '2026-08-20T00:00:00.000Z',
        source: 'metalcraft',
        data: { kind: 'exhibition' },
      },
      {
        id: 'event_ext_tfam_ispy_love',
        title: '[Sample] TFAM — Contemporary Taiwan',
        startDate: '2026-10-04T01:00:00.000Z',
        endDate: '2026-12-27T10:00:00.000Z',
        status: 'published',
        createdAt: '2026-08-20T00:00:00.000Z',
        updatedAt: '2026-08-20T00:00:00.000Z',
        source: 'sample',
        data: { kind: 'exhibition', sample: true },
      },
      {
        id: 'event_nx',
        title: 'Nx draft',
        startDate: '2026-12-20T19:00:00.000Z',
        endDate: '2026-12-20T21:00:00.000Z',
        status: 'draft',
        createdAt: '2026-08-20T00:00:00.000Z',
        updatedAt: '2026-08-20T00:00:00.000Z',
        data: { kind: 'exhibition' },
      },
    ]);
    assert.deepEqual(listed.map(event => event.id), ['event_mc_forged_light']);
    assert.equal(listed[0]?.domainKind, 'exhibition');
  });

  it('maps ticket-not-on-sale sessions without purchasable inventory', () => {
    const fixturesPath = resolve(
      process.cwd(),
      'libs/api-fixtures/src/events.json'
    );
    const fixtures = JSON.parse(readFileSync(fixturesPath, 'utf8')) as {
      events: Array<{ id: string; data?: Record<string, unknown>; tags?: string[] }>;
    };
    const row = fixtures.events.find(event => event.id === 'event_mc_ticket_tbd');
    assert.ok(row);
    const mapped = toPortalEvent({
      id: row.id,
      title: 'Hammer & Fire II',
      description: 'demo',
      location: 'Taipei',
      startDate: '2027-06-06T02:00:00.000Z',
      endDate: '2027-06-06T08:00:00.000Z',
      status: 'published',
      createdAt: '2027-01-01T00:00:00.000Z',
      updatedAt: '2027-01-01T00:00:00.000Z',
      tags: row.tags,
      data: row.data,
    });
    const session = mapped.sessions[0];
    assert.equal(session?.saleState, 'not_on_sale');
    assert.equal(session?.tickets.length, 0);
  });

  it('maps NACT official closure next to catalog dates', () => {
    const fixturesPath = resolve(
      process.cwd(),
      'libs/api-fixtures/src/events.json'
    );
    const fixtures = JSON.parse(readFileSync(fixturesPath, 'utf8')) as {
      events: Array<{ id: string; data?: Record<string, unknown> }>;
    };
    const row = fixtures.events.find(
      event => event.id === 'event_ext_nact_shojo_manga'
    );
    assert.ok(row);
    const mapped = toPortalEvent({
      id: row.id,
      title: 'NACT',
      description: 'demo',
      location: 'Tokyo',
      startDate: '2026-10-28T01:00:00.000Z',
      endDate: '2027-02-08T08:30:00.000Z',
      status: 'published',
      createdAt: '2026-12-16T00:00:00.000Z',
      updatedAt: '2026-12-16T00:00:00.000Z',
      region: 'TOKYO',
      timezone: 'Asia/Tokyo',
      data: row.data,
    });
    const inline = formatEventClosureInline(
      mapped.closures,
      'zh-TW',
      'Asia/Tokyo'
    );
    assert.ok(inline?.includes('12/28'));
    assert.ok(inline?.includes('1/5'));
  });
});
