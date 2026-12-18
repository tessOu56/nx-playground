import { ConflictException, NotFoundException } from '@nestjs/common';

import { OrdersService } from './orders.service';

describe('OrdersService.cancel', () => {
  const prisma = {
    order: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    ticket: {
      findMany: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const service = new OrdersService(prisma as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws ORDER_NOT_FOUND when missing', async () => {
    prisma.order.findUnique.mockResolvedValue(null);
    await expect(service.cancel('missing', {})).rejects.toBeInstanceOf(
      NotFoundException
    );
  });

  it('throws ORDER_STATE_CONFLICT for cancelled orders', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'ord_1',
      eventId: 'evt_1',
      userId: 'user_1',
      status: 'cancelled',
      data: JSON.stringify({ version: 2 }),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await expect(service.cancel('ord_1', {})).rejects.toBeInstanceOf(
      ConflictException
    );
  });
});