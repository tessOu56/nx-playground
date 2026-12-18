import type { Order } from '@/types';

export function optimisticCancelledOrder(
  order: Order,
  updatedAt = new Date().toISOString()
): Order {
  return {
    ...order,
    status: 'cancelled',
    updatedAt,
  };
}

export function patchOrdersListAfterCancel(
  orders: Order[] | undefined,
  orderId: string,
  updatedAt = new Date().toISOString()
): Order[] | undefined {
  return orders?.map(order =>
    order.id === orderId ? optimisticCancelledOrder(order, updatedAt) : order
  );
}