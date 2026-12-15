export type PaymentRecordStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'completed'
  | 'verifying'
  | 'cancelled'
  | 'processing'
  | 'refunded'
  | 'partial_refunded';

export type Payment = {
  id: string;
  orderId: string;
  amount: number;
  status: PaymentRecordStatus;
} & Record<string, unknown>;