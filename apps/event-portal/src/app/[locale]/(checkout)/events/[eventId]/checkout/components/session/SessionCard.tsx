'use client';

import type { Session, SessionTicketSaleState } from '@/types';

interface SessionCardProps {
  session: Session;
  displayName: string;
  groupName: string;
  isSelected: boolean;
  isAvailable: boolean;
  remainingTickets: number;
  saleState: SessionTicketSaleState;
  statusLabel: string;
  onSelect: () => void;
}

export function SessionCard({
  session,
  displayName,
  groupName,
  isSelected,
  isAvailable,
  statusLabel,
  saleState,
  onSelect,
}: SessionCardProps) {
  return (
    <label
      className={`border rounded-lg p-3 transition-all duration-200 min-w-[200px] block${
        isAvailable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
      } ${
        isSelected
          ? 'border-blue-500 bg-blue-50 shadow-md'
          : isAvailable
            ? 'border-gray-200 hover:border-blue-300 hover:shadow-sm'
            : 'border-gray-200 bg-gray-50'
      }`}
    >
      <input
        type='radio'
        name={groupName}
        value={session.id}
        checked={isSelected}
        disabled={!isAvailable}
        onChange={() => isAvailable && onSelect()}
        className='sr-only'
        data-testid={`session-radio-${session.id}`}
      />
      <div className='space-y-2'>
        <div className='flex items-center justify-between'>
          <span
            className='font-medium text-gray-900 text-sm truncate'
            data-testid={`session-display-name-${session.id}`}
          >
            {displayName}
          </span>
          {isAvailable ? (
            <span
              className={`w-3 h-3 border-2 rounded-full flex-shrink-0 ${
                isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
              }`}
              aria-hidden
            />
          ) : null}
        </div>
        <div className='space-y-1'>
          <p className='text-xs text-gray-600 font-medium'>{session.time}</p>
        </div>
        <div className='pt-1 border-t border-gray-100'>
          <p
            className={`text-xs font-medium ${
              saleState === 'on_sale'
                ? 'text-green-600'
                : saleState === 'closed'
                  ? 'text-red-500'
                  : 'text-gray-600'
            }`}
          >
            {statusLabel}
          </p>
        </div>
      </div>
    </label>
  );
}