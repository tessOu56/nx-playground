import { describe, expect, it, vi } from 'vitest';

import { cancelOrder } from './operations';
import {
  IDEMPOTENCY_KEY_HEADER,
  REQUEST_ID_HEADER,
} from './write-path';

describe('cancelOrder client', () => {
  it('POSTs cancel path with idempotency and request headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () =>
        JSON.stringify({
          id: 'ord_1',
          eventId: 'evt_1',
          userId: 'user_1',
          status: 'cancelled',
          data: { version: 3 },
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-02T00:00:00.000Z',
        }),
    });
    const previous = globalThis.fetch;
    globalThis.fetch = fetchMock as typeof fetch;
    try {
      await cancelOrder(
        'ord_1',
        { reason: 'no show', expectedVersion: 2 },
        { idempotencyKey: 'idem-cancel', requestId: 'trace-cancel' }
      );
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/orders/ord_1/cancel'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            [IDEMPOTENCY_KEY_HEADER]: 'idem-cancel',
            [REQUEST_ID_HEADER]: 'trace-cancel',
          }),
        })
      );
    } finally {
      globalThis.fetch = previous;
    }
  });
});