import type { EventStackOrder } from '@nx-playground/api-client/event-stack';

import { parseIsoCurrency } from '../money/currency';

import type { PaymentMethod } from '../../types/bill';
import type { Order, OrderStatus } from '../../types/order';
import type { OrderListItem } from '../../types/orderList';

export function paymentMethodFromData(
  data: Record<string, unknown>
): PaymentMethod {
  if (data.paymentMethod === 'atm') return 'atm';
  if (data.paymentMethod === 'third_party') return 'third_party';
  return 'cash';
}

export function orderStatusFromApi(status: string): OrderStatus {
  if (
    status === 'pending' ||
    status === 'confirmed' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'pending';
}

export function toPortalOrder(api: EventStackOrder): Order {
  const quantity =
    Number(api.data.totalTickets ?? api.data.quantity ?? 1) || 1;
  const totalAmount = Number(api.data.totalAmount ?? 0) || 0;
  const currency = parseIsoCurrency(api.data.currency);
  const versionRaw = api.data.version;
  const concurrencyVersion =
    typeof versionRaw === 'number' && Number.isInteger(versionRaw) && versionRaw >= 1
      ? versionRaw
      : 1;

  return {
    id: api.id,
    eventId: api.eventId,
    userId: api.userId,
    quantity,
    totalAmount,
    ...(currency ? { currency } : {}),
    status: orderStatusFromApi(api.status),
    paymentMethod: paymentMethodFromData(api.data),
    createdAt: api.createdAt,
    updatedAt: api.updatedAt,
    concurrencyVersion,
  };
}

export function toPortalOrderListItem(
  api: EventStackOrder,
  event?: {
    title?: string;
    date?: string;
    currency?: 'TWD' | 'JPY';
  }
): OrderListItem {
  const order = toPortalOrder(api);
  return {
    ...order,
    currency: order.currency ?? event?.currency,
    itemsCount: order.quantity,
    eventTitle: event?.title,
    eventDate: event?.date,
    billStatus: api.status,
    paymentRecords: 0,
    orderItemsSummary: {
      totalItems: order.quantity,
      ticketTypes: [],
    },
  };
}
