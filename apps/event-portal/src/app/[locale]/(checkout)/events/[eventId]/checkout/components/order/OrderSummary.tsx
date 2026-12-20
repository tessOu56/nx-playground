'use client';

import { useRef, useState } from 'react';

import { Button, useToast } from '@/components';
import { createSubmissionIdempotencyKey } from '@/libs/api/idempotency-key';
import { useCreateOrder } from '@/libs/api/hooks/useOrders';
import { EventStackHttpError } from '@nx-playground/api-client/event-stack';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { useLocalizedRouter } from '@/libs/i18n';
import { formatMoney } from '@/libs/money/currency';
import { canStartLineLogin, useLiff } from '@/libs';
import { useAttendeeUserId } from '@/libs/line/useAttendeeUserId';
import { useCheckoutStore } from '@/stores/checkoutStore';
import { useOrderStore } from '@/stores/orderStore';
import type { Event, PaymentMethod } from '@/types';

import {
  CHECKOUT_REGISTER_HINT_ID,
  checkoutSelectionHintCopy,
  shouldShowCheckoutSelectionHint,
} from './order-summary-hint';

interface OrderSummaryProps {
  event: Event;
  locale: string;
}

export function OrderSummary({ event, locale }: OrderSummaryProps) {
  const copy = demoCopy(locale);
  const router = useLocalizedRouter();
  const summaryCurrency = event.currency ?? 'TWD';
  const { addToast } = useToast();
  const createOrderMutation = useCreateOrder();
  const { isReady, isLiffIdentity } = useAttendeeUserId();
  const { login, isInitialized } = useLiff();
  const lineLoginReady = canStartLineLogin();
  const { setSelectedOrderId } = useOrderStore();
  const submissionIdempotencyKey = useRef<string | null>(null);
  const submitLock = useRef(false);
  const [recoveryRequestId, setRecoveryRequestId] = useState<string | null>(
    null
  );
  const [submitFailed, setSubmitFailed] = useState(false);

  // 使用 store 方法獲取所有需要的狀態和計算
  const {
    getSelectedSessionData,
    getSelectedTicketDetails,
    getTotalAmount,
    getTotalTickets,
    canProceed,
    clearCheckoutData,
  } = useCheckoutStore();

  const selectedSessionData = getSelectedSessionData(event) as {
    name: string;
    time: string;
  } | null;
  const selectedTicketDetails = getSelectedTicketDetails(event);
  const totalAmount = getTotalAmount(event);
  const totalTickets = getTotalTickets(event);
  const canProceedToNext = canProceed(event);
  const isFreeCheckout = totalAmount === 0 && totalTickets > 0;
  const hasError = !event?.sessions || event.sessions.length === 0;
  const showSelectionHint = shouldShowCheckoutSelectionHint({
    hasError,
    isReady,
    canProceedToNext,
  });
  const eventHasPaidTickets = Boolean(
    event.sessions?.some(session =>
      session.tickets?.some(ticket => ticket.price > 0)
    )
  );
  const selectionHint = checkoutSelectionHintCopy(
    copy,
    totalTickets > 0 ? totalAmount === 0 : !eventHasPaidTickets
  );

  // 處理下一步導航
  const handleNextStep = async () => {
    if (submitLock.current || !canProceedToNext) return;
    submitLock.current = true;

    // 從 store 獲取當前狀態
    const { selectedSession, selectedTickets, selectedPaymentMethod } =
      useCheckoutStore.getState();
    const settlementPaymentMethod =
      totalAmount === 0 ? ('cash' as PaymentMethod) : selectedPaymentMethod;

    submissionIdempotencyKey.current ??= createSubmissionIdempotencyKey(
      `checkout:${event.id}`
    );
    setRecoveryRequestId(null);
    setSubmitFailed(false);

    const orderData = {
      eventId: event.id,
      sessionId: selectedSession ?? '',
      tickets: selectedTickets,
      paymentMethod: settlementPaymentMethod as PaymentMethod,
      totalAmount,
      totalTickets,
      currency: summaryCurrency,
      idempotencyKey: submissionIdempotencyKey.current,
    };

    try {
      const result = await createOrderMutation.mutateAsync(orderData);

      submissionIdempotencyKey.current = null;
      setSelectedOrderId(result.order.id);
      clearCheckoutData();

      router.push(`/orders/${result.order.id}`);
    } catch (error) {
      submitLock.current = false;
      console.error('創建訂單失敗:', error);
      const requestId =
        error instanceof EventStackHttpError ? error.requestId : null;
      setRecoveryRequestId(requestId);
      setSubmitFailed(true);
      addToast({
        message: copy.checkoutSubmitFailed,
        type: 'error',
        duration: 8000,
      });
    }
  };

  return (
    <div
      className='bg-white border-t shadow-lg p-4'
      data-testid='checkout-order-summary'
    >
      <div className='max-w-4xl mx-auto'>
        {/* 訂單詳情 */}
        <div className='mb-3'>
          <h3 className='text-lg font-semibold text-gray-900 mb-1'>訂單總計</h3>
          <p className='text-xs text-gray-500 mb-2'>{event.title}</p>

          {/* 場次資訊 */}
          {selectedSessionData && (
            <div className='text-sm text-gray-600 mb-2 rounded-md bg-gray-50 px-3 py-2'>
              <p className='text-xs uppercase tracking-wide text-gray-400 mb-0.5'>
                場次
              </p>
              <p>
                <span className='font-medium'>{selectedSessionData.name}</span>
                <span className='mx-2'>•</span>
                <span>{selectedSessionData.time}</span>
              </p>
            </div>
          )}

          {/* 票券詳情 */}
          {selectedTicketDetails.length > 0 && (
            <div className='space-y-1 mb-2'>
              {selectedTicketDetails.map(ticket => (
                <div
                  key={`${ticket.name}-${ticket.quantity}`}
                  className='text-sm text-gray-600 flex justify-between'
                >
                  <span>
                    {ticket.name} × {ticket.quantity}
                  </span>
                  <span className='font-medium'>
                    {ticket.price === 0
                      ? copy.checkoutOrderTotalFree
                      : formatMoney(
                          ticket.price * ticket.quantity,
                          ticket.currency ?? summaryCurrency,
                          locale
                        )}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* 總計 */}
          <div className='flex items-center justify-between pt-2 border-t border-gray-200'>
            <div className='text-sm text-gray-600'>
              {totalTickets > 0 ? `共 ${totalTickets} 張票券` : '尚未選擇票券'}
            </div>
            <div
              className='text-xl font-bold text-blue-600'
              data-testid='checkout-order-total'
            >
              {totalAmount === 0 && totalTickets > 0
                ? copy.checkoutOrderTotalFree
                : formatMoney(totalAmount, summaryCurrency, locale)}
            </div>
          </div>
          {isFreeCheckout ? (
            <p
              className='mt-2 text-xs text-gray-600'
              data-testid='checkout-free-registration-note'
            >
              {copy.checkoutFreeRegistrationNote}
            </p>
          ) : null}
        </div>

        {/* 按鈕 */}
        <Button
          onClick={handleNextStep}
          disabled={
            !canProceedToNext ||
            hasError ||
            !isReady ||
            createOrderMutation.isPending
          }
          aria-describedby={
            showSelectionHint ? CHECKOUT_REGISTER_HINT_ID : undefined
          }
          variant='primary'
          className='w-full h-11 text-base font-semibold'
        >
          {createOrderMutation.isPending
            ? '送出中…'
            : hasError
              ? '無法結帳'
              : !isReady
                ? copy.checkoutCtaLoadingIdentity
                : copy.checkoutRegisterCtaLabel}
        </Button>

        {submitFailed ? (
          <p
            className='text-sm text-red-700 mt-2 text-center'
            role='alert'
            data-testid='checkout-submit-error'
          >
            {copy.checkoutSubmitFailed}
          </p>
        ) : null}

        {recoveryRequestId ? (
          <p
            className='text-xs text-red-600 mt-2 text-center'
            data-testid='checkout-error-request-id'
          >
            若問題持續，請提供 requestId 給客服：
            <span className='font-mono ml-1'>{recoveryRequestId}</span>
          </p>
        ) : null}

        {hasError ? (
          <p className='text-xs text-red-500 mt-2 text-center'>
            活動資料異常，無法進行結帳
          </p>
        ) : !isReady ? (
          <p className='text-xs text-gray-500 mt-2 text-center'>
            {copy.checkoutIdentityLoading}
          </p>
        ) : (
          <>
            {showSelectionHint ? (
              <p
                id={CHECKOUT_REGISTER_HINT_ID}
                className='text-xs text-gray-600 mt-2 text-center'
                data-testid='checkout-register-selection-hint'
              >
                {selectionHint}
              </p>
            ) : null}
            {!isLiffIdentity ? (
              <div
                className='mt-2 text-center'
                data-testid='attendee-demo-identity'
              >
                <p className='text-xs text-amber-700'>
                  {copy.checkoutIdentityOptional}
                  {lineLoginReady && isInitialized
                    ? ` ${copy.checkoutIdentityOptionalBind}`
                    : ''}
                </p>
                {lineLoginReady && isInitialized ? (
                  <button
                    type='button'
                    onClick={() => login()}
                    className='mt-2 text-xs font-medium text-foreground underline underline-offset-2'
                    data-testid='checkout-line-login'
                  >
                    {copy.lineLogin}
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
