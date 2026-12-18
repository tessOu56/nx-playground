import { describe, expect, it, vi } from 'vitest';

import { eventStackRequest } from './http';
import {
  IDEMPOTENCY_KEY_HEADER,
  REQUEST_ID_HEADER,
  EventStackHttpError,
} from './write-path';

describe('eventStackRequest write-path headers', () => {
  it('propagates X-Request-Id and Idempotency-Key', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      headers: { get: () => 'application/json' },
      text: async () => '{"id":"o1"}',
    });
    const previous = globalThis.fetch;
    globalThis.fetch = fetchMock as typeof fetch;
    try {
      await eventStackRequest('/orders', {
        method: 'POST',
        body: '{}',
        requestId: 'req-123',
        idempotencyKey: 'idem-456',
      });
      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            [REQUEST_ID_HEADER]: 'req-123',
            [IDEMPOTENCY_KEY_HEADER]: 'idem-456',
          }),
        })
      );
    } finally {
      globalThis.fetch = previous;
    }
  });

  it('throws EventStackHttpError for structured 400 bodies', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: { get: () => 'application/json' },
      text: async () =>
        JSON.stringify({
          code: 'VALIDATION_ERROR',
          message: 'Invalid order payload',
          requestId: 'trace-1',
        }),
    });
    const previous = globalThis.fetch;
    globalThis.fetch = fetchMock as typeof fetch;
    try {
      await expect(eventStackRequest('/orders', { method: 'POST' })).rejects.toBeInstanceOf(
        EventStackHttpError
      );
    } finally {
      globalThis.fetch = previous;
    }
  });
});