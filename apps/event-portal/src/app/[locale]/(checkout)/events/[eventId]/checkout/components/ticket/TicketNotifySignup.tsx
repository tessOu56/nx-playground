'use client';

import { Button } from '@/components';
import { demoCopy } from '@/libs/i18n/demo-copy';
import type { SessionTicketSaleState } from '@/types';

interface TicketNotifySignupProps {
  locale: string;
  saleState: SessionTicketSaleState;
  onSignup?: () => void;
}

export function TicketNotifySignup({
  locale,
  saleState,
  onSignup,
}: TicketNotifySignupProps) {
  const copy = demoCopy(locale);
  const isWaitlist = saleState === 'sold_out_waitlist';
  const title = isWaitlist ? copy.notifyWaitlistTitle : copy.notifyOnSaleTitle;
  const body = isWaitlist ? copy.notifyWaitlistBody : copy.notifyOnSaleBody;

  return (
    <div className='rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6'>
      <h3 className='text-lg font-semibold text-gray-900'>{title}</h3>
      <p className='mt-2 text-sm leading-6 text-gray-600'>{body}</p>
      <Button
        type='button'
        className='mt-4'
        onClick={onSignup}
        data-testid='ticket-notify-signup'
      >
        {copy.notifySignupButton}
      </Button>
    </div>
  );
}