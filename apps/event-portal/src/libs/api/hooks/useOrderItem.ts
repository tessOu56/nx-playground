import { useQuery } from '@tanstack/react-query';
import { getOrder, listOrderTickets } from '@nx-playground/api-client/event-stack';

import {
  demoOrderItemsFromSnapshot,
  readDemoOrderSnapshot,
} from '../demo-order-store';
import { mockOrderItems } from '../../mock/orderItems';
import { mockRegistrationForms } from '../../mock/registrationForms';

// 根據訂單 ID 獲取訂單項目
export function useOrderItems(orderId: string) {
  return useQuery({
    queryKey: ['orderItems', orderId],
    queryFn: async () => {
      const orderItems = mockOrderItems.filter(
        item => item.orderId === orderId
      );

      // 為每個 orderItem 添加對應的報名表
      const enhancedOrderItems = orderItems.map(orderItem => {
        const registrationForm = mockRegistrationForms.find(
          form => form.orderItemId === orderItem.id
        );
        return {
          ...orderItem,
          registrationForm,
        };
      });

      if (enhancedOrderItems.length > 0) return enhancedOrderItems;
      const snapshot = readDemoOrderSnapshot(orderId);
      if (snapshot) return demoOrderItemsFromSnapshot(snapshot);
      try {
        const [order, tickets] = await Promise.all([
          getOrder(orderId),
          listOrderTickets(orderId),
        ]);
        if (tickets.items.length === 0) return [];
        return demoOrderItemsFromSnapshot({ order, tickets: tickets.items });
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
    enabled: !!orderId,
  });
}
