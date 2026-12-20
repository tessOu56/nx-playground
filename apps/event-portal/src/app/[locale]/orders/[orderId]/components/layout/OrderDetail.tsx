'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';

import { OrderCancelAction, OrderInfoHeader } from '../order';

import { useOrder, useOrderItems, useOrderTickets, useBillByOrder } from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { withLocale } from '@/libs/i18n/localeRoutes';
import { getOrderScenario } from '@/libs/utils/orderUtils';

interface OrderDetailProps {
  orderId: string;
}

export function OrderDetail({ orderId }: OrderDetailProps) {
  const params = useParams();
  const locale = String(params?.locale ?? 'zh-TW');
  const copy = demoCopy(locale);

  const {
    data: order,
    isLoading: orderLoading,
    error: orderError,
  } = useOrder(orderId);
  const { data: orderItems, isLoading: itemsLoading } = useOrderItems(orderId);
  const { data: tickets, isLoading: ticketsLoading } = useOrderTickets(orderId);
  const { data: bill, isLoading: billLoading } = useBillByOrder(orderId);

  const isLoading =
    orderLoading || itemsLoading || ticketsLoading || billLoading;
  const error = orderError;

  const scenario =
    order && bill ? getOrderScenario(order, bill, orderItems) : 'unknown';

  if (isLoading) {
    return null;
  }

  if (error) {
    return (
      <div className='text-center' role='alert' data-testid='event-stack-api-error'>
        <div className='rounded-lg border border-red-200 bg-red-50 p-6'>
          <h3 className='mb-2 text-xl font-semibold text-red-900'>載入失敗</h3>
          <p className='mb-4 text-red-700'>無法載入訂單資訊：{error.message}</p>
        </div>
      </div>
    );
  }

  if (!order?.id) {
    return (
      <div className='text-center'>
        <div className='rounded-lg border border-yellow-200 bg-yellow-50 p-6'>
          <h3 className='mb-2 text-xl font-semibold text-yellow-900'>訂單不存在</h3>
          <p className='text-yellow-700'>
            {`找不到訂單 ${orderId}。若剛完成報名，請重新整理頁面。`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <OrderInfoHeader
        order={order}
        scenario={scenario}
        orderItems={orderItems ?? []}
        bill={bill}
      />

      <OrderCancelAction order={order} />

      <section className='rounded-xl border border-border bg-card p-5 shadow-sm'>
        <h2 className='text-base font-semibold text-foreground'>電子票券</h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          {order.totalAmount === 0
            ? copy.orderReceiptNextFree
            : copy.orderReceiptPayOnSite}
        </p>
        {tickets && tickets.length > 0 ? (
          <p className='mt-3'>
            <Link
              href={withLocale('/tickets/scan', locale)}
              className='text-sm font-medium text-primary underline-offset-2 hover:underline'
            >
              {copy.orderScanCheckIn}
            </Link>
          </p>
        ) : null}
        {tickets && tickets.length > 0 ? (
          <ul className='mt-4 space-y-3'>
            {tickets.map((ticket: { id: string; type: string; status: string }) => (
              <li
                key={ticket.id}
                className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2'
              >
                <span className='text-sm font-medium text-foreground'>
                  <span data-testid='order-ticket-number'>
                    {copy.ticketNumber} {ticket.id}
                  </span>
                  {' · '}
                  {ticket.status === 'issued' ? copy.ticketIssued : ticket.status}
                </span>
                <span className='flex flex-wrap items-center gap-3'>
                  <Link
                    href={withLocale(
                      `/orders/${orderId}/tickets/${ticket.id}/check-in`,
                      locale
                    )}
                    className='text-sm font-medium text-primary underline-offset-2 hover:underline'
                  >
                    {copy.orderShowQr}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className='mt-4 text-sm text-muted-foreground'>
            票券尚未發放。若訂單狀態為已確認仍無票券，請聯絡主辦。
          </p>
        )}
      </section>
    </div>
  );
}