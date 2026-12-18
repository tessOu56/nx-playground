import type { Request, Response } from 'express';

import { IdempotencyStore, payloadFingerprint } from './idempotency-store';

const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
const IDEMPOTENT_REPLAYED_HEADER = 'X-Idempotent-Replayed';

const orderIdempotency = new IdempotencyStore();

export function resetOrderIdempotencyStoreForTests(): void {
  orderIdempotency.clear();
}

export type IdempotentOrderCreateResult<T> =
  | { kind: 'replay'; status: number; body: T }
  | { kind: 'conflict' }
  | { kind: 'missing_key' }
  | { kind: 'execute' };

export function beginIdempotentOrderCreate<T>(
  request: Pick<Request, 'header' | 'body'>
): IdempotentOrderCreateResult<T> {
  const idempotencyKey = request.header(IDEMPOTENCY_KEY_HEADER)?.trim();
  if (!idempotencyKey) {
    return { kind: 'missing_key' };
  }

  const fingerprint = payloadFingerprint(request.body);
  const cached = orderIdempotency.lookup(idempotencyKey, fingerprint);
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

export function finishIdempotentOrderCreate(
  request: Pick<Request, 'header' | 'body'>,
  response: Pick<Response, 'setHeader' | 'statusCode'>,
  status: number,
  body: unknown
): void {
  const idempotencyKey = request.header(IDEMPOTENCY_KEY_HEADER)?.trim();
  if (!idempotencyKey) return;
  const fingerprint = payloadFingerprint(request.body);
  orderIdempotency.remember(idempotencyKey, fingerprint, {
    status,
    body: JSON.stringify(body),
    contentType: 'application/json; charset=utf-8',
  });
}

export function markIdempotentReplay(response: Pick<Response, 'setHeader'>): void {
  response.setHeader(IDEMPOTENT_REPLAYED_HEADER, 'true');
}