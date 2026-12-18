import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createOrderWriteBodySchema } from './create-order.schema';

describe('createOrderWriteBodySchema', () => {
  it('accepts a minimal valid registration payload', () => {
    const result = createOrderWriteBodySchema.safeParse({
      eventId: 'event_mc_forged_light',
      issueTickets: true,
      data: {
        tickets: { 'event_mc_forged_light-ticket': 1 },
        settlement: 'free',
      },
    });
    assert.equal(result.success, true);
  });

  it('rejects missing eventId', () => {
    const result = createOrderWriteBodySchema.safeParse({
      issueTickets: true,
    });
    assert.equal(result.success, false);
  });
});