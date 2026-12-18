import { createHash } from 'node:crypto';

export type IdempotencyCachedResponse = {
  fingerprint: string;
  status: number;
  body: string;
  contentType: string;
  createdAtMs: number;
};

export type IdempotencyLookup =
  | { kind: 'miss' }
  | { kind: 'replay'; entry: IdempotencyCachedResponse }
  | { kind: 'conflict' };

export type IdempotencyStoreOptions = {
  maxEntries?: number;
  ttlMs?: number;
};

const DEFAULT_MAX_ENTRIES = 256;
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys
    .map(key => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(',')}}`;
}

export function payloadFingerprint(payload: unknown): string {
  return createHash('sha256').update(stableStringify(payload)).digest('hex');
}

export class IdempotencyStore {
  private readonly maxEntries: number;
  private readonly ttlMs: number;
  private readonly entries = new Map<string, IdempotencyCachedResponse>();

  constructor(options?: IdempotencyStoreOptions) {
    this.maxEntries = options?.maxEntries ?? DEFAULT_MAX_ENTRIES;
    this.ttlMs = options?.ttlMs ?? DEFAULT_TTL_MS;
  }

  clear(): void {
    this.entries.clear();
  }

  private prune(nowMs = Date.now()): void {
    for (const [key, entry] of this.entries) {
      if (nowMs - entry.createdAtMs > this.ttlMs) {
        this.entries.delete(key);
      }
    }
    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
  }

  lookup(key: string, fingerprint: string): IdempotencyLookup {
    this.prune();
    const entry = this.entries.get(key);
    if (!entry) return { kind: 'miss' };
    if (entry.fingerprint !== fingerprint) return { kind: 'conflict' };
    return { kind: 'replay', entry };
  }

  remember(
    key: string,
    fingerprint: string,
    response: Omit<IdempotencyCachedResponse, 'fingerprint' | 'createdAtMs'>
  ): void {
    this.prune();
    this.entries.set(key, {
      fingerprint,
      ...response,
      createdAtMs: Date.now(),
    });
    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
  }
}