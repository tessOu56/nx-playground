'use client';

import { useParams } from 'next/navigation';

import { Button } from '@nx-playground/ui-components';

import { useLocalizedRouter } from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { formatMoney } from '@/libs/money/currency';
import type { OrderListItem } from '@/types';

export function OrderCard({ order }: { order: OrderListItem }) {
  const locale = String(useParams()?.locale ?? 'zh-TW');
  const copy = demoCopy(locale);
  const router = useLocalizedRouter();
  const currency = order.currency ?? 'TWD';

  const statusLabel =
    order.status === 'pending'
      ? copy.statusPending
      : order.status === 'confirmed'
        ? copy.statusConfirmed
        : order.status === 'completed'
          ? copy.statusCompleted
          : order.status === 'cancelled'
            ? copy.statusCancelled
            : order.status;

  return (
    <div
      className='rounded-lg border border-gray-200 p-4'
      data-testid={`ticket-wallet-order-${order.id}`}
    >
      <div className='flex flex-col justify-between gap-4 lg:flex-row lg:items-center'>
        <div className='flex-1'>
          <div className='mb-2 flex items-center justify-between gap-3'>
            <h3 className='text-lg font-semibold text-gray-900'>
              {copy.ticketOrder(order.id)}
            </h3>
            <span className='inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800'>
              {statusLabel}
            </span>
          </div>

          <div className='grid grid-cols-1 gap-3 text-sm md:grid-cols-2'>
            <div>
              <span className='text-gray-600'>{copy.ticketEvent}</span>
              <span className='ml-2 font-medium'>
                {order.eventTitle ?? order.eventId}
              </span>
            </div>
            <div>
              <span className='text-gray-600'>{copy.ticketAmount}</span>
              <span className='ml-2 font-medium'>
                {formatMoney(order.totalAmount, currency, locale)}
              </span>
            </div>
            <div>
              <span className='text-gray-600'>{copy.ticketCreated}</span>
              <span className='ml-2 font-medium'>
                {new Date(order.createdAt).toLocaleDateString(locale)}
              </span>
            </div>
          </div>
        </div>

        <Button
          onClick={() => router.push(`/orders/${order.id}`)}
          variant='primary'
          size='sm'
          className='w-full lg:w-40'
        >
          {copy.ticketView}
        </Button>
      </div>
    </div>
  );
}
