export const CANCELLABLE_ORDER_STATUSES = ['pending', 'confirmed'] as const;

export const TERMINAL_ORDER_STATUSES_BLOCKING_CANCEL = [
  'refunded',
  'checked_in',
] as const;

export type OrderCancelTransitionResult =
  | { ok: true }
  | {
      ok: false;
      code: 'ORDER_STATE_CONFLICT';
      currentStatus: string;
      allowedTransitions: string[];
    };

export function allowedTransitionsFrom(status: string): string[] {
  if ((CANCELLABLE_ORDER_STATUSES as readonly string[]).includes(status)) {
    return ['cancelled'];
  }
  return [];
}

export function validateOrderCancelTransition(
  currentStatus: string
): OrderCancelTransitionResult {
  if (currentStatus === 'cancelled') {
    return {
      ok: false,
      code: 'ORDER_STATE_CONFLICT',
      currentStatus,
      allowedTransitions: [],
    };
  }
  if (
    (TERMINAL_ORDER_STATUSES_BLOCKING_CANCEL as readonly string[]).includes(
      currentStatus
    )
  ) {
    return {
      ok: false,
      code: 'ORDER_STATE_CONFLICT',
      currentStatus,
      allowedTransitions: [],
    };
  }
  if (!(CANCELLABLE_ORDER_STATUSES as readonly string[]).includes(currentStatus)) {
    return {
      ok: false,
      code: 'ORDER_STATE_CONFLICT',
      currentStatus,
      allowedTransitions: allowedTransitionsFrom(currentStatus),
    };
  }
  return { ok: true };
}