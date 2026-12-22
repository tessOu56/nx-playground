'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  cancelOrder as cancelOrderApi,
  confirmOrder as confirmOrderApi,
  createOrder,
  listOrderTickets,
  EventStackHttpError,
} from '@nx-playground/api-client/event-stack';

import { toPortalOrder } from '../map-event-stack-order';
import { toPortalTicket } from '../map-event-stack-ticket';
import {
  optimisticCancelledOrder,
  patchOrdersListAfterCancel,
} from '../cancel-order-optimistic';
import { createSubmissionIdempotencyKey } from '../idempotency-key';

import { useAttendeeUserId } from '@/libs/line/useAttendeeUserId';

import {
  readDemoOrderSnapshot,
  saveDemoOrderSnapshot,
} from '../demo-order-store';
import type {
  EventStackOrder,
  EventStackTicket,
} from '@nx-playground/api-client/event-stack';

import type {
  Order,
  Bill,
  OrderItem,
  Ticket,
  PaymentMethod,
  OrderConfirmationRequest,
  OrderConfirmationResponse,
  Event,
} from '@/types';

const confirmOrder = async (
  request: OrderConfirmationRequest
): Promise<OrderConfirmationResponse> => {
  const order = await confirmOrderApi(request.orderId);
  return {
    success: true,
    order: { id: order.id } as Order,
  };
};

// 創建訂單和帳單 (mutation)
export function useCreateOrder() {
  const queryClient = useQueryClient();
  const { userId, isReady } = useAttendeeUserId();

  return useMutation({
    mutationFn: async (orderData: {
      eventId: string;
      sessionId: string;
      tickets: { [key: string]: number };
      paymentMethod: PaymentMethod;
      totalAmount: number;
      totalTickets: number;
      currency?: 'TWD' | 'JPY';
      idempotencyKey: string;
      requestId?: string;
    }) => {
      if (!isReady) {
        throw new Error('Attendee identity is not ready');
      }
      const settlement =
        orderData.totalAmount === 0 ? 'free' : 'pay_on_site';
      const apiOrder = (await createOrder(
        {
          eventId: orderData.eventId,
          userId,
          issueTickets: true,
          data: {
            sessionId: orderData.sessionId,
            tickets: orderData.tickets,
            settlement,
            paymentMethod: orderData.paymentMethod,
            totalAmount: orderData.totalAmount,
            totalTickets: orderData.totalTickets,
            ...(orderData.currency ? { currency: orderData.currency } : {}),
          },
        },
        {
          idempotencyKey: orderData.idempotencyKey,
          requestId: orderData.requestId,
        }
      )) as EventStackOrder & { tickets?: EventStackTicket[] };

      const confirmed = apiOrder;
      let listedItems = Array.isArray(apiOrder.tickets) ? apiOrder.tickets : [];
      if (listedItems.length === 0) {
        try {
          listedItems = (await listOrderTickets(confirmed.id)).items;
        } catch {
          listedItems = [];
        }
      }
      if (orderData.totalTickets > 0 && listedItems.length === 0) {
        throw new Error('Order was created but tickets were not issued');
      }
      const listed = { items: listedItems };
      saveDemoOrderSnapshot({ order: confirmed, tickets: listedItems });

      const orderId = confirmed.id;
      const billId = `bill-${confirmed.id}`;
      const now = confirmed.createdAt;
      const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const order: Order = {
        id: orderId,
        eventId: orderData.eventId,
        userId: confirmed.userId,
        quantity: orderData.totalTickets,
        totalAmount: orderData.totalAmount,
        currency: orderData.currency,
        status: 'confirmed',
        paymentMethod: orderData.paymentMethod,
        createdAt: now,
        updatedAt: confirmed.updatedAt,
      };

      const bill: Bill = {
        id: billId,
        orderId,
        eventId: orderData.eventId,
        userId: confirmed.userId,
        amount: orderData.totalAmount,
        status: 'pending',
        paymentMethod: orderData.paymentMethod,
        dueDate,
        createdAt: now,
        updatedAt: now,
        ...(orderData.paymentMethod === 'cash' && {
          qrCode: `qr-code-${Date.now()}`,
        }),
        ...(orderData.paymentMethod === 'atm' && {
          transferAccount: '12345',
          transferAmount: orderData.totalAmount,
        }),
      };

      return { order, bill, tickets: listed.items.map(toPortalTicket) };
    },
    onSuccess: ({ order, bill, tickets }, variables) => {
      console.log('useCreateOrder onSuccess:', { order, bill });
      // 更新訂單 cache
      queryClient.setQueryData(['orders'], (oldOrders: Order[] = []) => [
        ...oldOrders,
        order,
      ]);

      // 為新創建的訂單生成訂單項目；票券來自 confirm 契約
      const orderItems: OrderItem[] = [];

      // 根據購買的票券類型生成訂單項目和票券
      Object.entries(variables.tickets).forEach(([ticketTypeId, quantity]) => {
        const qty = quantity as number;

        // 從活動資料獲取票券類型的實際資訊
        const event = queryClient.getQueryData(['event', variables.eventId]) as
          | Event
          | undefined;
        const session = event?.sessions.find(s => s.id === variables.sessionId);
        const ticketType = session?.tickets?.find(
          (t: any) => t.id === ticketTypeId
        );

        // 生成訂單項目
        const orderItem: OrderItem = {
          id: `${order.id}-item-${ticketTypeId}`,
          orderId: order.id,
          eventId: variables.eventId,
          sessionId: variables.sessionId,
          ticketTypeId,
          ticketTypeName: ticketType?.name ?? `票券類型 ${ticketTypeId}`,
          quantity: qty,
          unitPrice: ticketType?.price ?? 0,
          totalPrice: (ticketType?.price ?? 0) * qty,
          status: 'issued', // 直接出票
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
          // ticketId 會在生成票券時設置
        };

        // 對齊 API 出票；不另造 mock ticket id
        for (let i = 1; i <= qty; i++) {
          const issued = tickets[orderItems.length];
          const ticketId = issued?.id ?? `${order.id}-ticket-${ticketTypeId}-${i}`;
          const itemForTicket: OrderItem = {
            ...orderItem,
            id: `${orderItem.id}-${i}`,
            quantity: 1,
            totalPrice: ticketType?.price ?? 0,
            ticketId,
          };

          orderItems.push(itemForTicket);
        }
      });

      // 更新訂單狀態為已確認（因為已出票）
      const updatedOrder = {
        ...order,
        status: 'confirmed' as const,
        orderItems,
        tickets,
      };

      queryClient.setQueryData(['order', order.id], updatedOrder);
      queryClient.setQueryData(['orderItems', order.id], orderItems);
      queryClient.setQueryData(['tickets', 'order', order.id], tickets);
      queryClient.setQueryData(
        ['event-stack', 'tickets', 'order', order.id],
        tickets
      );
      queryClient.setQueryData(['bill', 'order', order.id], bill);

      console.log('Order stored in cache with key:', ['order', order.id]);

      queryClient.setQueryData(
        ['orders', 'user', order.userId],
        (oldOrders: Order[] = []) => [...oldOrders, order]
      );

      // 更新帳單 cache
      queryClient.setQueryData(['bills'], (oldBills: Bill[] = []) => [
        ...oldBills,
        bill,
      ]);

      queryClient.setQueryData(
        ['bills', 'user', bill.userId],
        (oldBills: Bill[] = []) => [...oldBills, bill]
      );
    },
  });
}

// 更新訂單狀態 (mutation)
export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      status,
    }: {
      orderId: string;
      status?: Order['status'];
    }) => {
      // 模擬 API 調用
      // const response = await api.put(`/orders/${orderId}`, { status });
      // return response.data;

      return { orderId, status };
    },
    onSuccess: ({ orderId, status }) => {
      // 更新訂單 cache
      queryClient.setQueryData(
        ['order', orderId],
        (oldOrder: Order | undefined) => {
          if (!oldOrder) return oldOrder;
          return {
            ...oldOrder,
            status: status ?? oldOrder.status,
            updatedAt: new Date().toISOString(),
          };
        }
      );

      // 更新所有訂單列表
      queryClient.setQueryData(['orders'], (oldOrders: Order[] = []) =>
        oldOrders.map(order =>
          order.id === orderId
            ? {
                ...order,
                status: status ?? order.status,
                updatedAt: new Date().toISOString(),
              }
            : order
        )
      );

      // 更新用戶相關的訂單
      queryClient.invalidateQueries({
        queryKey: ['orders', 'user'],
      });
    },
  });
}

export type CancelOrderVariables = {
  orderId: string;
  reason?: string;
  expectedVersion?: number;
  idempotencyKey: string;
  requestId?: string;
};

export type CancelOrderMutationError = {
  message: string;
  requestId: string | null;
  code: string | null;
};

// 取消訂單（寫路徑：idempotency + optimistic rollback）
export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: CancelOrderVariables) => {
      const apiOrder = await cancelOrderApi(
        variables.orderId,
        {
          reason: variables.reason,
          expectedVersion: variables.expectedVersion,
        },
        {
          idempotencyKey: variables.idempotencyKey,
          requestId: variables.requestId,
        }
      );
      const snapshot = readDemoOrderSnapshot(apiOrder.id);
      if (snapshot) {
        saveDemoOrderSnapshot({
          order: apiOrder,
          tickets: snapshot.tickets.map(ticket => ({
            ...ticket,
            status: 'cancelled',
            updatedAt: apiOrder.updatedAt,
          })),
        });
      }
      return toPortalOrder(apiOrder);
    },
    onMutate: async variables => {
      const detailKey = ['event-stack', 'order', variables.orderId] as const;
      await queryClient.cancelQueries({ queryKey: detailKey });
      const previousDetail = queryClient.getQueryData<Order>(detailKey);
      const optimisticUpdated = previousDetail
        ? optimisticCancelledOrder(previousDetail)
        : undefined;
      if (optimisticUpdated) {
        queryClient.setQueryData(detailKey, optimisticUpdated);
      }

      const listPatch = (items: Order[] | undefined) =>
        patchOrdersListAfterCancel(items, variables.orderId);

      const previousLists: Array<{
        key: readonly unknown[];
        data: unknown;
      }> = [];
      for (const key of [
        ['event-stack', 'ordersList', 'user'] as const,
        ['orders', 'user'] as const,
        ['orders'] as const,
      ]) {
        const queries = queryClient.getQueriesData<Order[]>({ queryKey: key });
        for (const [queryKey, data] of queries) {
          previousLists.push({ key: queryKey, data });
          if (Array.isArray(data)) {
            queryClient.setQueryData(queryKey, listPatch(data));
          }
        }
      }

      return { previousDetail, previousLists };
    },
    onError: (_error, variables, context) => {
      const detailKey = ['event-stack', 'order', variables.orderId] as const;
      if (context?.previousDetail !== undefined) {
        queryClient.setQueryData(detailKey, context.previousDetail);
      }
      for (const entry of context?.previousLists ?? []) {
        queryClient.setQueryData(entry.key, entry.data);
      }
    },
    onSuccess: (order, variables) => {
      queryClient.setQueryData(['event-stack', 'order', variables.orderId], order);
      queryClient.invalidateQueries({
        queryKey: ['event-stack', 'ordersList', 'user'],
      });
    },
  });
}

export function cancelOrderMutationError(error: unknown): CancelOrderMutationError {
  if (error instanceof EventStackHttpError) {
    return {
      message: error.message,
      requestId: error.requestId,
      code: error.code,
    };
  }
  return {
    message: error instanceof Error ? error.message : '取消訂單失敗',
    requestId: null,
    code: null,
  };
}

export function createCancelOrderIdempotencyKey(orderId: string): string {
  return createSubmissionIdempotencyKey(`cancel:${orderId}`);
}

// 確認訂單 (mutation)
export function useConfirmOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: confirmOrder,
    onSuccess: (response, variables) => {
      // 更新訂單狀態
      queryClient.setQueryData(
        ['order', variables.orderId],
        (oldOrder: Order | undefined) => {
          if (!oldOrder) return oldOrder;
          return {
            ...oldOrder,
            status: 'confirmed',
            updatedAt: new Date().toISOString(),
          };
        }
      );

      // 更新所有訂單列表
      queryClient.setQueryData(['orders'], (oldOrders: Order[] = []) =>
        oldOrders.map(order =>
          order.id === variables.orderId
            ? {
                ...order,
                status: 'confirmed',
                updatedAt: new Date().toISOString(),
              }
            : order
        )
      );

      // 更新相關查詢
      queryClient.invalidateQueries({
        queryKey: ['orders', 'user'],
      });
    },
  });
}
