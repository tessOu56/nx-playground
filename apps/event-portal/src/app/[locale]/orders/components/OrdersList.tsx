'use client';

import { Input, Button } from '@nx-playground/ui-components';
import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';

import { OrderCard } from './OrderCard';

import { CoreSelect } from '@/components';
import {
  useUsers,
  useLocalizedRouter,
  useOrdersListByUser,
  createGetUserName,
  useAttendeeUserId,
} from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';
import type { OrderListItem } from '@/types';

export function OrdersList() {
  const locale = String(useParams()?.locale ?? 'zh-TW');
  const copy = demoCopy(locale);
  const router = useLocalizedRouter();
  const [filteredOrders, setFilteredOrders] = useState<OrderListItem[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const { userId, isReady, isLiffIdentity } = useAttendeeUserId();

  const { data: orders, isLoading, error } = useOrdersListByUser(userId, {
    enabled: isReady,
  });
  const { data: users } = useUsers();

  const getUserName = createGetUserName(users);

  useEffect(() => {
    let filtered = orders ?? [];

    if (selectedStatus !== 'all') {
      filtered = filtered.filter(
        (order: OrderListItem) =>
          order.status === selectedStatus || order.billStatus === selectedStatus
      );
    }

    if (searchTerm) {
      const needle = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (order: OrderListItem) =>
          order.id.toLowerCase().includes(needle) ||
          order.eventId.toLowerCase().includes(needle) ||
          (order.eventTitle?.toLowerCase().includes(needle) ?? false) ||
          getUserName(order.userId).toLowerCase().includes(needle)
      );
    }

    setFilteredOrders(filtered);
  }, [orders, selectedStatus, searchTerm, getUserName]);

  if (!isReady || isLoading) {
    return (
      <div className='rounded-lg bg-white p-6 shadow-md'>
        <div className='text-center'>
          <h1 className='mb-2 text-xl font-semibold text-gray-900'>
            {copy.ticketsLoading}
          </h1>
          <p className='text-gray-600'>{copy.ticketsLead}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className='rounded-lg bg-white p-6 shadow-md'
        role='alert'
        data-testid='event-stack-api-error'
      >
        <div className='text-center'>
          <h1 className='mb-2 text-xl font-semibold text-gray-900'>
            {copy.ticketsLoadFailed}
          </h1>
          <Button
            onClick={() => window.location.reload()}
            variant='destructive'
            className='w-full'
          >
            {copy.reloadPage}
          </Button>
        </div>
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className='rounded-lg bg-white p-6 shadow-md' data-testid='ticket-wallet-empty'>
        <div className='text-center'>
          <h1 className='mb-2 text-xl font-semibold text-gray-900'>
            {copy.ticketsEmpty}
          </h1>
          <p className='mb-4 text-gray-600'>{copy.ticketsEmptyHint}</p>
          <Button
            onClick={() => router.push('/events')}
            variant='primary'
            className='w-full'
          >
            {copy.navEvents}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6 text-gray-700' data-testid='ticket-wallet'>
      <h1 className='m-0 text-center text-3xl font-bold text-gray-900'>
        {copy.ticketsTitle}
      </h1>
      <p className='my-0 text-center text-gray-600'>{copy.ticketsLead}</p>
      {!isLiffIdentity ? (
        <p
          className='text-center text-sm text-amber-700'
          data-testid='attendee-demo-identity'
        >
          {copy.ticketsGuestNote}
        </p>
      ) : null}

      <div className='rounded-lg bg-white p-6 shadow-md'>
        <div className='flex flex-col gap-4 sm:flex-row'>
          <div className='flex-1'>
            <label className='mb-2 block text-sm font-medium text-gray-700'>
              {copy.ticketsSearch}
            </label>
            <Input
              type='text'
              placeholder={copy.ticketsSearchPlaceholder}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className='w-full'
            />
          </div>
          <div className='sm:w-48'>
            <label className='mb-2 block text-sm font-medium text-gray-700'>
              {copy.ticketsStatus}
            </label>
            <CoreSelect
              value={selectedStatus}
              onValueChange={setSelectedStatus}
              options={[
                { value: 'all', label: copy.ticketsAllStatuses },
                { value: 'pending', label: copy.statusPending },
                { value: 'confirmed', label: copy.statusConfirmed },
                { value: 'completed', label: copy.statusCompleted },
                { value: 'cancelled', label: copy.statusCancelled },
              ]}
              placeholder={copy.ticketsStatus}
            />
          </div>
        </div>
      </div>

      <div className='rounded-lg bg-white p-6 shadow-md'>
        <h2 className='mb-4 text-xl font-semibold text-gray-900'>
          {copy.ticketsCount(filteredOrders.length)}
        </h2>

        {filteredOrders.length === 0 ? (
          <div className='py-8 text-center'>
            <p className='text-gray-500'>{copy.emptySearch}</p>
          </div>
        ) : (
          <div className='space-y-4'>
            {filteredOrders.map(order => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
