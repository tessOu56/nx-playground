import { z } from 'zod';

const ticketsMapSchema = z.record(
  z.string().min(1),
  z.number().int().min(0).max(50)
);

export const createOrderWriteBodySchema = z
  .object({
    eventId: z.string().min(1),
    userId: z.string().min(1).optional(),
    status: z.enum(['pending', 'confirmed', 'cancelled']).optional(),
    issueTickets: z.boolean().optional(),
    data: z
      .object({
        sessionId: z.string().min(1).optional(),
        tickets: ticketsMapSchema.optional(),
        settlement: z.enum(['free', 'pay_on_site']).optional(),
        paymentMethod: z.string().optional(),
        totalAmount: z.number().finite().optional(),
        totalTickets: z.number().int().min(0).optional(),
        currency: z.enum(['TWD', 'JPY']).optional(),
      })
      .passthrough()
      .optional(),
  })
  .strict();

export type CreateOrderWriteBody = z.infer<typeof createOrderWriteBodySchema>;