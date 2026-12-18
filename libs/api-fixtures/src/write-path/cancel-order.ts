import { validateOrderCancelTransition } from './order-state-machine';
import {
  appendAuditEvent,
  bumpOrderVersion,
  readOrderVersion,
} from './order-version';

import type { CancelOrderWriteBody } from './cancel-order.schema';

export type CancelOrderCommand = CancelOrderWriteBody & {
  requestId?: string;
};

export type CancelOrderApplied<
  OrderShape extends {
    status: string;
    data: Record<string, unknown>;
    updatedAt: string | Date;
  },
> =
  {
    kind: 'success';
    order: OrderShape;
    cancelledAt: string;
  };

export type CancelOrderFailure =
  | {
      kind: 'state_conflict';
      currentStatus: string;
      allowedTransitions: string[];
    }
  | {
      kind: 'version_conflict';
      currentVersion: number;
      expectedVersion: number;
    };

export function applyOrderCancellation<
  OrderShape extends {
    status: string;
    data: Record<string, unknown>;
    updatedAt: string | Date;
  },
>(
  order: OrderShape,
  command: CancelOrderCommand,
  cancelledAt: string
): CancelOrderApplied<OrderShape> | CancelOrderFailure {
  const transition = validateOrderCancelTransition(order.status);
  if (!transition.ok) {
    return {
      kind: 'state_conflict',
      currentStatus: transition.currentStatus,
      allowedTransitions: transition.allowedTransitions,
    };
  }

  const currentVersion = readOrderVersion(order.data);
  if (
    command.expectedVersion !== undefined &&
    command.expectedVersion !== currentVersion
  ) {
    return {
      kind: 'version_conflict',
      currentVersion,
      expectedVersion: command.expectedVersion,
    };
  }

  const nextVersion = bumpOrderVersion(order.data);
  let nextData: Record<string, unknown> = { ...order.data, version: nextVersion };
  nextData = appendAuditEvent(nextData, {
    at: cancelledAt,
    action: 'order.cancelled',
    fromStatus: order.status,
    toStatus: 'cancelled',
    reason: command.reason,
    requestId: command.requestId,
  });
  nextData = {
    ...nextData,
    cancelledAt,
    ...(command.reason ? { cancellationReason: command.reason } : {}),
  };

  const updated: OrderShape = {
    ...order,
    status: 'cancelled',
    data: nextData,
    updatedAt: cancelledAt,
  };

  return { kind: 'success', order: updated, cancelledAt };
}