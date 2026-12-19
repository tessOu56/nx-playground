'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components';
import {
  readDemoNotify,
  saveDemoNotify,
} from '@/libs/catalog/demo-notify-store';
import { demoCopy } from '@/libs/i18n/demo-copy';
import type { SessionTicketSaleState } from '@/types';

interface TicketNotifySignupProps {
  locale: string;
  saleState: SessionTicketSaleState;
  eventId: string;
  sessionId: string;
}

export function TicketNotifySignup({
  locale,
  saleState,
  eventId,
  sessionId,
}: TicketNotifySignupProps) {
  const copy = demoCopy(locale);
  const isWaitlist = saleState === 'sold_out_waitlist';
  const title = isWaitlist ? copy.notifyWaitlistTitle : copy.notifyOnSaleTitle;
  const body = isWaitlist ? copy.notifyWaitlistBody : copy.notifyOnSaleBody;
  const buttonLabel = isWaitlist
    ? copy.notifyWaitlistButton
    : copy.notifyOnSaleButton;
  const kind = isWaitlist ? 'waitlist' : 'notify';
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    setConfirmed(readDemoNotify(eventId, sessionId) === kind);
  }, [eventId, sessionId, kind]);

  return (
    <div className='rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6'>
      <h3 className='text-lg font-semibold text-gray-900'>{title}</h3>
      <p className='mt-2 text-sm leading-6 text-gray-600'>{body}</p>
      <p className='mt-2 text-sm leading-6 text-gray-600'>
        {copy.notifySimulatedOnly}
      </p>
      {confirmed ? (
        <p
          className='mt-4 text-sm font-medium text-gray-900'
          data-testid='ticket-notify-confirmed'
          role='status'
        >
          {isWaitlist ? copy.notifyWaitlistConfirmed : copy.notifyOnSaleConfirmed}
        </p>
      ) : (
        <Button
          type='button'
          className='mt-4'
          onClick={() => {
            saveDemoNotify(eventId, sessionId, kind);
            setConfirmed(true);
          }}
          data-testid={
            isWaitlist ? 'ticket-waitlist-signup' : 'ticket-notify-signup'
          }
        >
          {buttonLabel}
        </Button>
      )}
    </div>
  );
}
