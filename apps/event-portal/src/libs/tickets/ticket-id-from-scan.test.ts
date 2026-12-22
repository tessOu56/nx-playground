import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ticketIdFromScan } from './ticket-id-from-scan';

describe('ticketIdFromScan', () => {
  it('keeps a typed ticket number', () => {
    assert.equal(ticketIdFromScan('  ticket_abc  '), 'ticket_abc');
  });

  it('reads the ticket id from a verify link', () => {
    assert.equal(
      ticketIdFromScan(
        'https://nx-event-portal.vercel.app/zh-TW/tickets/verify/ticket_abc'
      ),
      'ticket_abc'
    );
  });
});
