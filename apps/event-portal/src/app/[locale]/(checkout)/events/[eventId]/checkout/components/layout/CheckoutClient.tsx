'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import {
  SessionSelector,
  TicketSelector,
  PaymentMethodSelector,
  OrderSummary,
  SessionSkeleton,
  TicketSkeleton,
  OrderSkeleton,
  PaymentSkeleton,
  SessionError,
  TicketError,
  PaymentError,
  OrderError,
} from '..';

import { useToast } from '@/components';
import { useEvent } from '@/libs/api/hooks';
import { useCheckoutStore } from '@/stores/checkoutStore';
import { eventSupportsRegistrationFlow } from '@/libs/catalog/session-sale';
import { isExternalExhibitionEventId } from '@/libs/catalog/event-origin';
import { demoCopy } from '@/libs/i18n/demo-copy';
import {
  shouldShowOrderSummary,
  shouldShowPaymentSection,
} from '@/stores/checkoutSelection';
import type { Session, SessionTicket, PaymentMethod } from '@/types';

interface CheckoutClientProps {
  eventId: string;
  paymentMethods: Array<{
    value: PaymentMethod;
    label: string;
    description: string;
    disabled?: boolean;
  }>;
}

export function CheckoutClient({
  eventId,
  paymentMethods,
}: CheckoutClientProps) {
  const searchParams = useSearchParams();
  const locale = String(useParams()?.locale ?? 'zh-TW');
  const { addToast } = useToast();

  // 使用 checkout store
  const {
    reconcileEventContext,
    setSelectedSession,
    setSelectedTickets,
    setSelectedPaymentMethod,
  } = useCheckoutStore();
  const selectedSession = useCheckoutStore(state => state.selectedSession);
  const selectedTickets = useCheckoutStore(state => state.selectedTickets);
  const selectedPaymentMethod = useCheckoutStore(
    state => state.selectedPaymentMethod
  );

  // 從快取讀取事件資料
  const { data: event, isLoading, error } = useEvent(eventId);

  useEffect(() => {
    if (event?.sessions) {
      reconcileEventContext(eventId, event.sessions);
    }
  }, [eventId, event?.sessions, reconcileEventContext]);

  // 從 URL 參數中獲取預選的場次和票券
  useEffect(() => {
    const sessionParam = searchParams.get('session');
    const ticketParam = searchParams.get('ticket');
    const quantityParam = searchParams.get('quantity');

    if (
      sessionParam &&
      event?.sessions?.some((s: Session) => s.id === sessionParam)
    ) {
      setSelectedSession(sessionParam);

      // 如果有預選的票券，設置初始數量
      if (ticketParam && quantityParam) {
        const quantity = parseInt(quantityParam, 10);
        if (quantity > 0) {
          // 檢查票券是否存在且數量不超過可用數量
          const ticket = event.sessions
            ?.flatMap((s: Session) => s.tickets)
            .find((t: SessionTicket) => t.id === ticketParam);

          if (ticket) {
            const maxQuantity = ticket.availableQuantity;
            const finalQuantity = Math.min(quantity, maxQuantity);
            setSelectedTickets({ [ticketParam]: finalQuantity });

            // 如果預選數量超過可用數量，顯示提示
            if (quantity > maxQuantity) {
              addToast({
                message: `${ticket.name} 最多只能選擇 ${maxQuantity} 張，已自動調整`,
                type: 'warning',
                duration: 5000,
              });
            }
          }
        }
      }
    }
  }, [
    searchParams,
    event?.sessions,
    addToast,
    setSelectedSession,
    setSelectedTickets,
  ]);

  const showPayment = Boolean(
    event &&
      shouldShowPaymentSection(event, selectedSession, selectedTickets)
  );
  const solePaymentMethod =
    paymentMethods.filter(method => !method.disabled).length === 1
      ? paymentMethods.find(method => !method.disabled)?.value
      : undefined;

  useEffect(() => {
    if (!showPayment || !solePaymentMethod) return;
    if (selectedPaymentMethod === solePaymentMethod) return;
    setSelectedPaymentMethod(solePaymentMethod);
  }, [
    showPayment,
    solePaymentMethod,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
  ]);

  // 載入中狀態 - 顯示各個組件的 skeleton
  if (isLoading) {
    return (
      <div className='space-y-6'>
        <SessionSkeleton />
        <TicketSkeleton />
        <PaymentSkeleton />
        <OrderSkeleton />
      </div>
    );
  }

  // 錯誤狀態 - 使用專用錯誤組件
  if (error || !event) {
    return (
      <div className='space-y-6'>
        <SessionError
          type='loading-error'
          eventTitle={event?.title}
          eventLocation={event?.location}
        />
        <TicketError type='loading-error' />
        <PaymentError type='loading-error' />
        <OrderError type={error ? 'loading-error' : 'no-event-data'} />
      </div>
    );
  }

  const copy = demoCopy(locale);
  const canRegister = eventSupportsRegistrationFlow(event);
  const isExternal = isExternalExhibitionEventId(event.id);

  const showOrderSummary = shouldShowOrderSummary(event, selectedSession);

  if (!canRegister) {
    return (
      <div
        className='rounded-lg bg-white p-6 text-center shadow-md'
        data-testid='checkout-unavailable'
      >
        <h2 className='text-lg font-semibold text-gray-900'>
          {isExternal ? copy.checkoutExternalTitle : '目前無法報名'}
        </h2>
        <p className='mt-2 text-sm text-gray-600'>
          {isExternal
            ? copy.checkoutExternalLead
            : '這場活動已舉辦、已下架，或售票已截止。請回到列表選其他場次。'}
        </p>
        {isExternal && event.sourceUrl ? (
          <a
            href={event.sourceUrl}
            target='_blank'
            rel='noopener noreferrer'
            className='mt-4 inline-flex items-center justify-center rounded-md bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:opacity-90'
          >
            {copy.goToOfficial}
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* 場次選擇 */}
      <SessionSelector event={event} />

      {/* 票卷選擇 */}
      <TicketSelector event={event} />

      {showPayment ? (
        <PaymentMethodSelector paymentMethods={paymentMethods} />
      ) : null}

      {showOrderSummary ? (
        <OrderSummary event={event} locale={locale} />
      ) : null}
    </div>
  );
}
