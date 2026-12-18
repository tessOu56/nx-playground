'use client';

import { useId, useRef, useState } from 'react';

import { Button } from '@/components';
import {
  cancelOrderMutationError,
  createCancelOrderIdempotencyKey,
  useCancelOrder,
} from '@/libs/api/hooks/useOrderMutations';
import type { Order } from '@/types';

const CANCELLABLE_STATUSES: Order['status'][] = ['pending', 'confirmed'];

interface OrderCancelActionProps {
  order: Order;
}

export function OrderCancelAction({ order }: OrderCancelActionProps) {
  const dialogTitleId = useId();
  const reasonFieldId = useId();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [recoveryRequestId, setRecoveryRequestId] = useState<string | null>(
    null
  );
  const idempotencyKeyRef = useRef<string | null>(null);
  const cancelMutation = useCancelOrder();

  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    return null;
  }

  const openConfirm = () => {
    idempotencyKeyRef.current ??= createCancelOrderIdempotencyKey(order.id);
    setRecoveryRequestId(null);
    setConfirmOpen(true);
  };

  const closeConfirm = () => {
    if (cancelMutation.isPending) return;
    setConfirmOpen(false);
  };

  const handleConfirmCancel = async () => {
    const idempotencyKey =
      idempotencyKeyRef.current ?? createCancelOrderIdempotencyKey(order.id);
    idempotencyKeyRef.current = idempotencyKey;
    setRecoveryRequestId(null);

    try {
      await cancelMutation.mutateAsync({
        orderId: order.id,
        reason: reason.trim() || undefined,
        expectedVersion: order.concurrencyVersion,
        idempotencyKey,
      });
      idempotencyKeyRef.current = null;
      setConfirmOpen(false);
      setReason('');
    } catch (error) {
      const parsed = cancelOrderMutationError(error);
      setRecoveryRequestId(parsed.requestId);
    }
  };

  return (
    <section
      className='rounded-xl border border-border bg-card p-5 shadow-sm'
      aria-labelledby='order-cancel-heading'
    >
      <h2 id='order-cancel-heading' className='text-base font-semibold text-foreground'>
        取消訂單
      </h2>
      <p className='mt-1 text-sm text-muted-foreground'>
        取消後票券將失效。此操作會送往 API 並附帶 Idempotency-Key，避免重複提交。
      </p>

      {!confirmOpen ? (
        <Button
          type='button'
          variant='secondary'
          className='mt-4 border-red-200 text-red-800 hover:bg-red-50'
          onClick={openConfirm}
          data-testid='order-cancel-open'
        >
          取消此訂單
        </Button>
      ) : (
        <div
          className='mt-4 rounded-lg border border-red-200 bg-red-50/80 p-4'
          role='dialog'
          aria-modal='true'
          aria-labelledby={dialogTitleId}
        >
          <h3 id={dialogTitleId} className='text-sm font-semibold text-red-900'>
            確認取消訂單？
          </h3>
          <p className='mt-2 text-sm text-red-800'>
            訂單 {order.id} 取消後無法透過此頁面復原。
          </p>
          <label htmlFor={reasonFieldId} className='mt-3 block text-sm text-red-900'>
            取消原因（選填）
          </label>
          <textarea
            id={reasonFieldId}
            className='mt-1 w-full rounded-md border border-red-200 bg-white px-3 py-2 text-sm'
            rows={3}
            maxLength={500}
            value={reason}
            onChange={event => setReason(event.target.value)}
            disabled={cancelMutation.isPending}
          />
          {recoveryRequestId ? (
            <p
              className='mt-3 text-sm text-red-900'
              role='alert'
              data-testid='order-cancel-error-request-id'
            >
              取消失敗。請提供 requestId：{recoveryRequestId}
            </p>
          ) : null}
          <div className='mt-4 flex flex-wrap gap-2'>
            <Button
              type='button'
              variant='secondary'
              onClick={closeConfirm}
              disabled={cancelMutation.isPending}
            >
              返回
            </Button>
            <Button
              type='button'
              className='bg-red-700 hover:bg-red-800'
              onClick={() => void handleConfirmCancel()}
              disabled={cancelMutation.isPending}
              data-testid='order-cancel-confirm'
            >
              {cancelMutation.isPending ? '取消中…' : '確認取消'}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}