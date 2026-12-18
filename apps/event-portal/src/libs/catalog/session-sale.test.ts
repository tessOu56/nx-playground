import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadFixtureEvents } from '@nx-playground/api-fixtures';

import { toPortalEvent } from '@/libs/api/event-stack-map';
import { demoCopy } from '@/libs/i18n/demo-copy';

import {
  eventRegistrationIsNotifyOnly,
  eventSupportsRegistrationFlow,
} from './session-sale';

describe('event detail registration CTA', () => {
  it('uses notify-only flow for Hammer & Fire II (ticket TBD)', () => {
    const row = loadFixtureEvents().find(event => event.id === 'event_mc_ticket_tbd');
    assert.ok(row);
    const event = toPortalEvent({
      id: row.id,
      title: row.title,
      description: row.description,
      location: row.location,
      startDate: row.startDate,
      endDate: row.endDate,
      status: 'published',
      createdAt: '2027-01-01T00:00:00.000Z',
      updatedAt: '2027-01-01T00:00:00.000Z',
      tags: row.tags,
      data: row.data,
    });
    assert.equal(eventSupportsRegistrationFlow(event), true);
    assert.equal(eventRegistrationIsNotifyOnly(event), true);
    const copy = demoCopy('zh-TW');
    const buttonLabel = eventRegistrationIsNotifyOnly(event)
      ? copy.notifyOnSaleButton
      : copy.registerCtaButton;
    assert.equal(buttonLabel, '登記開賣通知');
    assert.notEqual(buttonLabel, copy.registerCtaButton);
  });
});