import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEPLOYMENT_URL_DEFAULTS } from '@nx-playground/constants';

import type { EventDetail } from '@/types';

import {
  buildJsonLdExhibitionEvent,
  buildJsonLdWebApplication,
  buildJsonLdWebSite,
  eventPageStructuredData,
  serializeJsonLd,
} from './json-ld';

const PRODUCTION = DEPLOYMENT_URL_DEFAULTS.eventPortalWorker;

function sampleEvent(overrides: Partial<EventDetail> = {}): EventDetail {
  return {
    id: 'event_ext_tfam_ispy_love',
    vendorId: 'vendor_tfam',
    title: 'I Spy Love',
    description: 'Taipei Fine Arts Museum exhibition.',
    date: '2026-03-01',
    location: 'Taipei Fine Arts Museum',
    price: 0,
    image: '/placeholder-event.svg',
    likes: 0,
    attendees: 0,
    capacity: 0,
    category: 'exhibition',
    tags: [],
    status: 'upcoming',
    sessions: [],
    startsAt: '2026-03-01T00:00:00+08:00',
    endsAt: '2026-06-01T00:00:00+08:00',
    startTime: '10:00',
    organizerName: 'Taipei Fine Arts Museum',
    remainingSeats: 0,
    speakers: [],
    venue: { address: 'Taipei' },
    vendor: {
      id: 'vendor_tfam',
      events: 1,
      email: 'museum@example.test',
      lineOfficialAccountId: '',
      defaultBankAccount: {
        bankCode: '',
        accountNumber: '',
        accountName: '',
      },
    },
    lineSettings: {
      officialAccountId: '',
      description: '',
      displayName: '',
    },
    content: [],
    faq: [],
    region: 'TAIPEI',
    domainKind: 'exhibition',
    sourceUrl: 'https://www.tfam.museum/Exhibition/Exhibition_page.aspx',
    ...overrides,
  };
}

describe('JSON-LD builders', () => {
  it('emits factual WebSite + WebApplication without ratings or employer claims', () => {
    const website = buildJsonLdWebSite({
      locale: 'en',
      description: 'Exhibition catalog',
    });
    const app = buildJsonLdWebApplication({
      locale: 'en',
      description: 'Exhibition catalog',
    });

    assert.equal(website['@type'], 'WebSite');
    assert.equal(website.url, `${PRODUCTION}/en`);
    assert.equal(app['@type'], 'WebApplication');
    assert.equal(app.isAccessibleForFree, true);
    assert.equal(app.aggregateRating, undefined);
    assert.equal(website.aggregateRating, undefined);
    assert.doesNotMatch(JSON.stringify(website), /facebook\.com/);
    assert.doesNotMatch(JSON.stringify(app), /aggregateRating/);
    assert.doesNotMatch(JSON.stringify([website, app]), /localhost/);
  });

  it('emits ExhibitionEvent with real dates and no fake InStock offer', () => {
    const event = sampleEvent();
    const json = buildJsonLdExhibitionEvent({
      event,
      locale: 'zh-TW',
      canonicalUrl: `${PRODUCTION}/zh-TW/events/${event.id}`,
    });
    assert.equal(json['@type'], 'ExhibitionEvent');
    assert.equal(json.startDate, event.startsAt);
    assert.equal(json.endDate, event.endsAt);
    const offers = json.offers as { url?: string; availability?: string };
    assert.equal(offers.url, event.sourceUrl);
    assert.equal(offers.availability, undefined);
    assert.equal(json.aggregateRating, undefined);
  });

  it('omits offers when there is no official source URL', () => {
    const json = buildJsonLdExhibitionEvent({
      event: sampleEvent({ sourceUrl: undefined }),
      locale: 'en',
      canonicalUrl: `${PRODUCTION}/en/events/event_ext_tfam_ispy_love`,
    });
    assert.equal(json.offers, undefined);
  });

  it('escapes < in serialized JSON-LD', () => {
    const body = serializeJsonLd({
      '@type': 'WebPage',
      name: '</script><script>alert(1)',
    });
    assert.equal(body.includes('<'), false);
    assert.match(body, /\\u003c/);
  });

  it('includes BreadcrumbList item URLs on the production origin', () => {
    const nodes = eventPageStructuredData({
      event: sampleEvent(),
      locale: 'en',
      breadcrumbs: [
        { name: 'Home', path: '/en' },
        { name: 'Exhibitions', path: '/en/events' },
      ],
    });
    const crumbs = nodes.find(node => node['@type'] === 'BreadcrumbList');
    assert.ok(crumbs);
    const items = crumbs.itemListElement as Array<{ item: string }>;
    assert.equal(items[0].item, `${PRODUCTION}/en`);
    assert.doesNotMatch(JSON.stringify(nodes), /localhost/);
  });
});
