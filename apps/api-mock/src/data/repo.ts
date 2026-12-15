import type {
  CreateEventInput,
  CreateOrderInput,
  EventListResponse,
  EventRecord,
  OrderListResponse,
  OrderRecord,
  TicketRecord,
} from '@nx-playground/api-fixtures';

export type EventStackRepo = {
  ready: () => Promise<void>;
  storage: 'postgres' | 'memory';
  listEvents: (query: {
    status?: string;
    region?: string;
    page?: number;
    limit?: number;
  }) => Promise<EventListResponse>;
  getEvent: (id: string) => Promise<EventRecord | undefined>;
  createEvent: (input: CreateEventInput) => Promise<EventRecord>;
  updateEvent: (
    id: string,
    input: Partial<CreateEventInput>
  ) => Promise<EventRecord | undefined>;
  deleteEvent: (id: string) => Promise<boolean>;
  listOrders: (query: {
    userId?: string;
    page?: number;
    limit?: number;
  }) => Promise<OrderListResponse>;
  createOrder: (
    input: CreateOrderInput
  ) => Promise<OrderRecord | { error: string }>;
  getOrder: (id: string) => Promise<OrderRecord | undefined>;
  confirmOrder: (id: string) => Promise<OrderRecord | undefined>;
  listTicketsByOrder: (orderId: string) => Promise<TicketRecord[]>;
  getTicket: (id: string) => Promise<TicketRecord | undefined>;
  verifyTicket: (id: string) => Promise<
    | {
        ticket: TicketRecord;
        event: EventRecord;
        order: OrderRecord;
        isValid: boolean;
        verificationTime: string;
      }
    | undefined
  >;
  checkInTicket: (
    id: string
  ) => Promise<TicketRecord | { error: string } | undefined>;
};