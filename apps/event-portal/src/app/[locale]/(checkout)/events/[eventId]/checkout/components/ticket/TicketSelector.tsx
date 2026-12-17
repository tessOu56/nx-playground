'use client';

import { TicketCard } from './TicketCard';
import { TicketError } from './TicketError';
import { TicketNotifySignup } from './TicketNotifySignup';

import { useParams } from 'next/navigation';

import { useToast } from '@/components';
import {
  eventSessionSaleState,
  sessionAllowsNotifySignup,
  sessionAllowsPurchase,
} from '@/libs/catalog/session-sale';
import { useCheckoutStore } from '@/stores/checkoutStore';
import type { Event, Session, SessionTicket } from '@/types';

interface TicketSelectorProps {
  event: Event;
}

export function TicketSelector({ event }: TicketSelectorProps) {
  const locale = String(useParams()?.locale ?? 'zh-TW');
  const { selectedSession, selectedTickets, updateTicketQuantity } =
    useCheckoutStore();
  const { addToast } = useToast();

  const selectedSessionData = event.sessions?.find(
    (session: Session) => session.id === selectedSession
  );

  if (!selectedSession || !selectedSessionData) {
    return <TicketError type='no-session-selected' />;
  }

  // 處理票券數量變更
  const handleTicketQuantityChange = (ticketId: string, change: number) => {
    const currentQuantity = selectedTickets[ticketId] ?? 0;
    const newQuantity = Math.max(0, currentQuantity + change);

    // 找到對應的票券資訊
    const ticket = event.sessions
      ?.flatMap((s: Session) => s.tickets)
      .find((t: SessionTicket) => t.id === ticketId);

    if (!ticket) return;

    // 檢查是否超過可用數量
    const maxQuantity = ticket.availableQuantity;
    const finalQuantity = Math.min(newQuantity, maxQuantity);

    // 使用 store 方法更新票券數量
    updateTicketQuantity(ticketId, finalQuantity);

    // 如果嘗試超過可用數量，顯示提示
    if (newQuantity > maxQuantity) {
      addToast({
        message: `${ticket.name} 最多只能選擇 ${maxQuantity} 張`,
        type: 'warning',
        duration: 3000,
      });
    }
  };

  const saleState = eventSessionSaleState(event, selectedSessionData);

  if (sessionAllowsNotifySignup(saleState)) {
    return (
      <div className='bg-white rounded-lg shadow-md p-6' data-ticket-selector>
        <h2 className='text-xl font-semibold text-gray-900 mb-4'>報名狀態</h2>
        <TicketNotifySignup
          locale={locale}
          saleState={saleState}
          onSignup={() =>
            addToast({
              message: '已記錄您的通知登記（模擬，不會發票或扣款）。',
              type: 'success',
              duration: 4000,
            })
          }
        />
      </div>
    );
  }

  const purchasableTickets =
    selectedSessionData?.tickets?.filter(
      ticket =>
        sessionAllowsPurchase(saleState) && ticket.availableQuantity > 0
    ) ?? [];

  if (!sessionAllowsPurchase(saleState) || purchasableTickets.length === 0) {
    return <TicketError type='no-tickets' />;
  }

  return (
    <div className='bg-white rounded-lg shadow-md p-6' data-ticket-selector>
      <h2 className='text-xl font-semibold text-gray-900 mb-4'>選擇票券</h2>

      <div className='space-y-4'>
        {purchasableTickets.map(ticket => {
          const quantity = selectedTickets[ticket.id] ?? 0;

          return (
            <TicketCard
              key={ticket.id}
              event={event}
              ticket={ticket}
              quantity={quantity}
              locale={locale}
              onQuantityChange={handleTicketQuantityChange}
            />
          );
        })}
      </div>
    </div>
  );
}
