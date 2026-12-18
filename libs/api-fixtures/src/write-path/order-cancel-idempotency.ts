import type { Request, Response } from 'express';

import { IdempotencyStore, payloadFingerprint } from './idempotency-store';

const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
const IDEMPOTENT_REPLAYED_HEADER = 'X-Idempotent-Replayed';

const orderCancelIdempotency = new IdempotencyStore();

export function resetOrderCancelIdempotencyStoreForTests(): void {
  orderCancelIdempotency.clear();
}

export function cancelIdempotencyFingerprint(
  orderId: string,
  body: unknown
): string {
  return payloadFingerprint({ orderId, body });
}

export type IdempotentOrderCancelResult<T> =
  | { kind: 'replay'; status: number; body: T }
  | { kind: 'conflict' }
  | { kind: 'missing_key' }
  | { kind: 'execute' };

export function beginIdempotentOrderCancel<T>(
  request: Pick<Request, 'header' | 'body'>,
  orderId: string
): IdempotentOrderCancelResult<T> {
  const idempotencyKey = request.header(IDEMPOTENCY_KEY_HEADER)?.trim();
  if (!idempotencyKey) {
    return { kind: 'missing_key' };
  }

  const fingerprint = cancelIdempotencyFingerprint(orderId, request.body ?? {});
  const cached = orderCancelIdempotency.lookup(idempotencyKey, fingerprint);
  if (cached.kind === 'conflict') {
    return { kind: 'conflict' };
  }
  if (cached.kind === 'replay') {
    return {
      kind: 'replay',
      status: cached.entry.status,
      body: JSON.parse(cached.entry.body) as T,
    };
  }
  return { kind: 'execute' };
}

export function finishIdempotentOrderCancel(
  request: Pick<Request, 'header' | 'body'>,
  orderId: string,
  _response: Pick<Response, 'setHeader' | 'statusCode'>,
  status: number,
  body: unknown
): void {
  const idempotencyKey = request.header(IDEMPOTENCY_KEY_HEADER)?.trim();
  if (!idempotencyKey) return;
  const fingerprint = cancelIdempotencyFingerprint(orderId, request.body ?? {});
  orderCancelIdempotency.remember(idempotencyKey, fingerprint, {
    status,
    body: JSON.stringify(body),
    contentType: 'application/json; charset=utf-8',
  });
}

export function markIdempotentCancelReplay(
  response: Pick<Response, 'setHeader'>
): void {
  response.setHeader(IDEMPOTENT_REPLAYED_HEADER, 'true');
}

export function getOrderCancelIdempotencyStore(): IdempotencyStore {
  return orderCancelIdempotency;
}