export type OrderAuditEvent = {
  at: string;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  reason?: string;
  requestId?: string;
};

export function readOrderVersion(data: Record<string, unknown>): number {
  const raw = data.version;
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 1) {
    return raw;
  }
  return 1;
}

export function appendAuditEvent(
  data: Record<string, unknown>,
  event: OrderAuditEvent
): Record<string, unknown> {
  const existing = data.audit;
  const audit: OrderAuditEvent[] = Array.isArray(existing)
  ? (existing as OrderAuditEvent[])
    : [];
  return {
    ...data,
    audit: [...audit, event],
  };
}

export function bumpOrderVersion(data: Record<string, unknown>): number {
  const next = readOrderVersion(data) + 1;
  return next;
}