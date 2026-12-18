import { OrdersService } from './orders.service';

describe('OrdersService.confirm', () => {
  const tx = {
    order: { update: jest.fn() },
    ticket: { createMany: jest.fn() },
  };
  const prisma = {
    order: { findUnique: jest.fn() },
    $transaction: jest.fn(async (fn: (client: typeof tx) => unknown) =>
      fn(tx)
    ),
  };

  const service = new OrdersService(prisma as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('issues tickets with createMany inside a transaction', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'ord_1',
      eventId: 'evt_1',
      userId: 'user_1',
      status: 'pending',
      data: JSON.stringify({
        version: 1,
        tickets: { vip: 2, general: 1 },
      }),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    tx.order.update.mockResolvedValue({
      id: 'ord_1',
      eventId: 'evt_1',
      userId: 'user_1',
      status: 'confirmed',
      data: JSON.stringify({ version: 2 }),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const order = await service.confirm('ord_1');
    expect(order.status).toBe('confirmed');
    expect(tx.ticket.createMany).toHaveBeenCalledWith({
      data: [
        { orderId: 'ord_1', eventId: 'evt_1', type: 'vip', status: 'issued' },
        { orderId: 'ord_1', eventId: 'evt_1', type: 'vip', status: 'issued' },
        {
          orderId: 'ord_1',
          eventId: 'evt_1',
          type: 'general',
          status: 'issued',
        },
      ],
    });
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});