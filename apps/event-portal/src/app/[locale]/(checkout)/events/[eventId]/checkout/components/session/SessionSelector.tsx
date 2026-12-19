'use client';

import { useParams } from 'next/navigation';

import { SessionCard } from './SessionCard';
import { SessionError } from './SessionError';

import { SessionCarousel } from '@/components/carousel';
import {
  eventSessionSaleState,
  sessionAllowsPurchase,
} from '@/libs/catalog/session-sale';
import { sessionDisplayNameForEvent } from '@/libs/catalog/session-label';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { useCheckoutStore } from '@/stores/checkoutStore';
import type { Event, Session } from '@/types';

interface SessionSelectorProps {
  event: Event;
}

export function SessionSelector({ event }: SessionSelectorProps) {
  const locale = String(useParams()?.locale ?? 'zh-TW');
  const copy = demoCopy(locale);
  const { selectedSession, setSelectedSession } = useCheckoutStore();
  const groupName = `checkout-session-${event.id}`;

  const handleSessionSelect = (sessionId: string) => {
    setSelectedSession(sessionId);
    setTimeout(() => {
      const ticketSelector = document.querySelector('[data-ticket-selector]');
      ticketSelector?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);
  };

  const getRemainingTickets = (session: Session) => {
    const state = eventSessionSaleState(event, session);
    if (!sessionAllowsPurchase(state)) return 0;
    return (
      session.tickets?.reduce(
        (total, ticket) => total + ticket.availableQuantity,
        0
      ) ?? 0
    );
  };

  const sessionStatusLabel = (session: Session) => {
    const state = eventSessionSaleState(event, session);
    if (state === 'not_on_sale') return copy.sessionStatusNotOnSale;
    if (state === 'sold_out_waitlist') return copy.sessionStatusWaitlist;
    if (state === 'on_sale') {
      return copy.sessionRemaining(getRemainingTickets(session));
    }
    return copy.sessionStatusClosed;
  };

  const groupSessionsByRegion = (sessions: Session[]) => {
    const groups: { [key: string]: Session[] } = {};
    sessions.forEach(session => {
      const region =
        (session as Session & { region?: string }).region ?? session.date;
      if (!groups[region]) {
        groups[region] = [];
      }
      groups[region].push(session);
    });
    return groups;
  };

  const sessionGroups = groupSessionsByRegion(event.sessions ?? []);
  const hasSessions = event.sessions && event.sessions.length > 0;
  const hasSessionGroups = Object.keys(sessionGroups).length > 0;

  if (!hasSessions) {
    return (
      <SessionError
        type='no-sessions'
        eventTitle={event.title}
        eventLocation={event.location}
      />
    );
  }

  if (!hasSessionGroups) {
    return (
      <SessionError
        type='invalid-sessions'
        eventTitle={event.title}
        eventLocation={event.location}
      />
    );
  }

  const headingId = 'session-select-heading';

  return (
    <div className='bg-white rounded-lg shadow-md p-6'>
      <h2 id={headingId} className='text-xl font-semibold text-gray-900 mb-4'>
        {event.title} — {copy.sessionSelectTitle}
        <span className='text-sm text-gray-600 mx-2'>{event.location}</span>
      </h2>

      {Object.entries(sessionGroups).map(([region, sessions]) => (
        <div key={region} className='mb-6 last:mb-0'>
          <h3 className='text-lg font-medium text-gray-800 mb-3 border-b border-gray-200 pb-2'>
            {region}
          </h3>
          <div
            role='radiogroup'
            aria-labelledby={headingId}
            data-testid='session-radiogroup'
          >
            <SessionCarousel>
              {sessions.map((session: Session) => {
                const saleState = eventSessionSaleState(event, session);
                const isAvailable = saleState !== 'closed';
                const isSelected = selectedSession === session.id;

                const displayName = sessionDisplayNameForEvent(
                  session,
                  locale,
                  event.region,
                  event.timezone
                );

                return (
                  <SessionCard
                    key={session.id}
                    session={session}
                    displayName={displayName}
                    groupName={groupName}
                    isSelected={isSelected}
                    isAvailable={isAvailable}
                    remainingTickets={getRemainingTickets(session)}
                    saleState={saleState}
                    statusLabel={sessionStatusLabel(session)}
                    onSelect={() => handleSessionSelect(session.id)}
                  />
                );
              })}
            </SessionCarousel>
          </div>
        </div>
      ))}
    </div>
  );
}