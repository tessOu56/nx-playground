import { z } from 'zod';

export const cancelOrderWriteBodySchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(1, 'Cancellation reason is required when provided')
      .max(500)
      .optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export type CancelOrderWriteBody = z.infer<typeof cancelOrderWriteBodySchema>;