import { EventStackStore } from '@nx-playground/api-fixtures';
import {
  IDEMPOTENCY_KEY_HEADER,
  IDEMPOTENT_REPLAYED_HEADER,
  readRequestIdFromHeaders,
  REQUEST_ID_HEADER,
  resolveRequestId,
  structuredErrorBody,
} from '@nx-playground/api-client/event-stack';
import {
  cancelOrderWriteBodySchema,
  createOrderWriteBodySchema,
  type CreateOrderWriteBody,
  getOrderCancelIdempotencyStore,
  IdempotencyStore,
  cancelIdempotencyFingerprint,
  payloadFingerprint,
  resetOrderCancelIdempotencyStoreForTests,
} from '../../../../../libs/api-fixtures/src/write-path/index';

import {
  CACHE_POLICY,
  type CachePolicy,
  jsonResponseHeaders,
} from '../http/cache-control';

let store: EventStackStore | undefined;
const orderIdempotency = new IdempotencyStore();
const orderCreateInflight = new Map<
  string,
  { fingerprint: string; result: Promise<Response> }
>();

export function getLabelledDemoStore(): EventStackStore {
  store ??= new EventStackStore();
  return store;
}

export function resetLabelledDemoStore(): EventStackStore {
  store = new EventStackStore();
  orderIdempotency.clear();
  orderCreateInflight.clear();
  resetOrderCancelIdempotencyStoreForTests();
  return store;
}

type JsonInit = {
  status: number;
  body: unknown;
  requestId: string;
  cacheControl?: CachePolicy;
  extraHeaders?: Record<string, string>;
};

function jsonResponse(init: JsonInit): Response {
  const payload =
    init.body === undefined
      ? null
      : typeof init.body === 'string'
        ? init.body
        : JSON.stringify(init.body);
  const headers = new Headers(
    jsonResponseHeaders(init.cacheControl ?? CACHE_POLICY.NO_STORE)
  );
  headers.set(REQUEST_ID_HEADER, init.requestId);
  for (const [key, value] of Object.entries(init.extraHeaders ?? {})) {
    headers.set(key, value);
  }
  return new Response(payload, {
    status: init.status,
    headers,
  });
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  requestId: string,
  details?: unknown
): Response {
  return jsonResponse({
    status,
    body: structuredErrorBody(code, message, requestId, details),
    requestId,
  });
}

function match(
  method: string,
  pathname: string
): { name: string; params: Record<string, string> } | null {
  const eventsId = pathname.match(/^\/api\/events\/([^/]+)$/);
  const ordersCancel = pathname.match(/^\/api\/orders\/([^/]+)\/cancel$/);
  const ordersConfirm = pathname.match(/^\/api\/orders\/([^/]+)\/confirm$/);
  const ordersTickets = pathname.match(/^\/api\/orders\/([^/]+)\/tickets$/);
  const ticketsCheckIn = pathname.match(/^\/api\/tickets\/([^/]+)\/check-in$/);
  const ticketsVerify = pathname.match(/^\/api\/tickets\/([^/]+)\/verify$/);
  const ticketsId = pathname.match(/^\/api\/tickets\/([^/]+)$/);
  const ordersId = pathname.match(/^\/api\/orders\/([^/]+)$/);

  if (method === 'GET' && pathname === '/api/events') {
    return { name: 'listEvents', params: {} };
  }
  if (eventsId && method === 'GET') {
    return { name: 'getEvent', params: { id: eventsId[1] } };
  }
  if (method === 'GET' && pathname === '/api/orders') {
    return { name: 'listOrders', params: {} };
  }
  if (method === 'POST' && pathname === '/api/orders') {
    return { name: 'createOrder', params: {} };
  }
  if (ordersCancel && method === 'POST') {
    return { name: 'cancelOrder', params: { id: ordersCancel[1] } };
  }
  if (ordersConfirm && method === 'POST') {
    return { name: 'confirmOrder', params: { id: ordersConfirm[1] } };
  }
  if (ordersTickets && method === 'GET') {
    return { name: 'listOrderTickets', params: { id: ordersTickets[1] } };
  }
  if (ticketsCheckIn && method === 'POST') {
    return { name: 'checkInTicket', params: { id: ticketsCheckIn[1] } };
  }
  if (ticketsVerify && method === 'GET') {
    return { name: 'verifyTicket', params: { id: ticketsVerify[1] } };
  }
  if (ticketsId && method === 'GET') {
    return { name: 'getTicket', params: { id: ticketsId[1] } };
  }
  if (ordersId && method === 'GET') {
    return { name: 'getOrder', params: { id: ordersId[1] } };
  }
  return null;
}

async function handleCancelOrder(
  request: Request,
  orderId: string,
  requestId: string
): Promise<Response> {
  const idempotencyKey = request.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim();
  if (!idempotencyKey) {
    return errorResponse(
      400,
      'IDEMPOTENCY_KEY_REQUIRED',
      'Idempotency-Key header is required for order cancellation',
      requestId
    );
  }

  const rawText = await request.text();
  let parsedJson: unknown;
  try {
    parsedJson = rawText.trim() ? JSON.parse(rawText) : {};
  } catch {
    return errorResponse(
      400,
      'INVALID_JSON',
      'Request body must be JSON',
      requestId
    );
  }

  const validation = cancelOrderWriteBodySchema.safeParse(parsedJson);
  if (!validation.success) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'Invalid cancel payload',
      requestId,
      validation.error.flatten()
    );
  }

  const body = validation.data;
  const cancelIdempotency = getOrderCancelIdempotencyStore();
  const fingerprint = cancelIdempotencyFingerprint(orderId, body);
  const cached = cancelIdempotency.lookup(idempotencyKey, fingerprint);
  if (cached.kind === 'conflict') {
    return errorResponse(
      409,
      'IDEMPOTENCY_KEY_REUSED',
      'Idempotency-Key was already used with a different cancel payload',
      requestId
    );
  }
  if (cached.kind === 'replay') {
    return jsonResponse({
      status: cached.entry.status,
      body: cached.entry.body,
      requestId,
      extraHeaders: {
        [IDEMPOTENT_REPLAYED_HEADER]: 'true',
        'content-type': cached.entry.contentType,
      },
    });
  }

  const demoStore = getLabelledDemoStore();
  const result = demoStore.cancelOrder(orderId, {
    ...body,
    requestId,
  });
  if ('error' in result) {
    if (result.error === 'not_found') {
      return errorResponse(
        404,
        'ORDER_NOT_FOUND',
        `Order ${orderId} not found`,
        requestId
      );
    }
    if (result.error === 'state_conflict') {
      return errorResponse(
        409,
        'ORDER_STATE_CONFLICT',
        `Order ${orderId} cannot be cancelled from status ${result.currentStatus}`,
        requestId,
        {
          currentStatus: result.currentStatus,
          allowedTransitions: result.allowedTransitions,
        }
      );
    }
    return errorResponse(
      409,
      'ORDER_VERSION_CONFLICT',
      `Order ${orderId} version mismatch`,
      requestId,
      {
        currentVersion: result.currentVersion,
        expectedVersion: result.expectedVersion,
      }
    );
  }

  const successBody = JSON.stringify(result);
  cancelIdempotency.remember(idempotencyKey, fingerprint, {
    status: 200,
    body: successBody,
    contentType: 'application/json; charset=utf-8',
  });

  return jsonResponse({
    status: 200,
    body: successBody,
    requestId,
  });
}

async function handleCreateOrder(
  request: Request,
  requestId: string
): Promise<Response> {
  const idempotencyKey = request.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim();
  if (!idempotencyKey) {
    return errorResponse(
      400,
      'IDEMPOTENCY_KEY_REQUIRED',
      'Idempotency-Key header is required for order creation',
      requestId
    );
  }

  const rawText = await request.text();
  let parsedJson: unknown;
  try {
    parsedJson = rawText.trim() ? JSON.parse(rawText) : {};
  } catch {
    return errorResponse(
      400,
      'INVALID_JSON',
      'Request body must be JSON',
      requestId
    );
  }

  const validation = createOrderWriteBodySchema.safeParse(parsedJson);
  if (!validation.success) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'Invalid order payload',
      requestId,
      validation.error.flatten()
    );
  }

  const body = validation.data;
  const fingerprint = payloadFingerprint(body);
  const pending = orderCreateInflight.get(idempotencyKey);
  if (pending) {
    if (pending.fingerprint !== fingerprint) {
      return errorResponse(
        409,
        'IDEMPOTENCY_KEY_REUSED',
        'Idempotency-Key was already used with a different payload',
        requestId
      );
    }
    const shared = await pending.result;
    const replay = shared.clone();
    replay.headers.set(IDEMPOTENT_REPLAYED_HEADER, 'true');
    replay.headers.set(REQUEST_ID_HEADER, requestId);
    return replay;
  }

  const result = Promise.resolve().then(() =>
    createLabelledDemoOrder(idempotencyKey, fingerprint, body, requestId)
  );
  orderCreateInflight.set(idempotencyKey, { fingerprint, result });
  try {
    return await result;
  } finally {
    orderCreateInflight.delete(idempotencyKey);
  }
}

function createLabelledDemoOrder(
  idempotencyKey: string,
  fingerprint: string,
  body: CreateOrderWriteBody,
  requestId: string
): Response {
  const cached = orderIdempotency.lookup(idempotencyKey, fingerprint);
  if (cached.kind === 'conflict') {
    return errorResponse(
      409,
      'IDEMPOTENCY_KEY_REUSED',
      'Idempotency-Key was already used with a different payload',
      requestId
    );
  }
  if (cached.kind === 'replay') {
    return jsonResponse({
      status: cached.entry.status,
      body: cached.entry.body,
      requestId,
      extraHeaders: {
        [IDEMPOTENT_REPLAYED_HEADER]: 'true',
        'content-type': cached.entry.contentType,
      },
    });
  }

  const demoStore = getLabelledDemoStore();
  const created = demoStore.createOrder({
    eventId: body.eventId,
    userId: body.userId,
    status: body.status,
    data: body.data as Record<string, unknown> | undefined,
    issueTickets: body.issueTickets === true,
  });
  if ('error' in created) {
    return errorResponse(400, 'ORDER_REJECTED', created.error, requestId);
  }

  const successBody = JSON.stringify({
    ...created,
    tickets: demoStore.listTicketsByOrder(created.id),
  });
  orderIdempotency.remember(idempotencyKey, fingerprint, {
    status: 201,
    body: successBody,
    contentType: 'application/json; charset=utf-8',
  });

  return jsonResponse({
    status: 201,
    body: successBody,
    requestId,
  });
}

/**
 * Memory fixture BFF for the public labelled demo (catalog + registration, no payments).
 */
export async function handleLabelledDemoRequest(
  request: Request
): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const requestId = resolveRequestId(readRequestIdFromHeaders(request.headers));

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: { [REQUEST_ID_HEADER]: requestId },
    });
  }

  const route = match(method, url.pathname);
  if (!route) {
    return errorResponse(
      404,
      'NOT_FOUND',
      `labelled-demo has no ${method} ${url.pathname}`,
      requestId
    );
  }

  const demoStore = getLabelledDemoStore();

  switch (route.name) {
    case 'listEvents':
      return jsonResponse({
        status: 200,
        requestId,
        body: demoStore.listEvents({
          status: url.searchParams.get('status') ?? undefined,
          region: url.searchParams.get('region') ?? undefined,
          page: url.searchParams.get('page')
            ? Number(url.searchParams.get('page'))
            : undefined,
          limit: url.searchParams.get('limit')
            ? Number(url.searchParams.get('limit'))
            : 50,
        }),
        cacheControl: CACHE_POLICY.PUBLIC_CATALOG,
      });
    case 'getEvent': {
      const event = demoStore.getEvent(route.params.id);
      if (!event) {
        return errorResponse(
          404,
          'EVENT_NOT_FOUND',
          `Event ${route.params.id} not found`,
          requestId
        );
      }
      return jsonResponse({
        status: 200,
        body: event,
        requestId,
        cacheControl: CACHE_POLICY.PUBLIC_CATALOG,
      });
    }
    case 'listOrders':
      return jsonResponse({
        status: 200,
        requestId,
        body: demoStore.listOrders({
          userId: url.searchParams.get('userId') ?? undefined,
          page: url.searchParams.get('page')
            ? Number(url.searchParams.get('page'))
            : undefined,
          limit: url.searchParams.get('limit')
            ? Number(url.searchParams.get('limit'))
            : undefined,
        }),
      });
    case 'createOrder':
      return handleCreateOrder(request, requestId);
    case 'cancelOrder':
      return handleCancelOrder(request, route.params.id, requestId);
    case 'getOrder': {
      const order = demoStore.getOrder(route.params.id);
      if (!order) {
        return errorResponse(
          404,
          'ORDER_NOT_FOUND',
          `Order ${route.params.id} not found`,
          requestId
        );
      }
      return jsonResponse({ status: 200, body: order, requestId });
    }
    case 'confirmOrder': {
      const order = demoStore.confirmOrder(route.params.id);
      if (!order) {
        return errorResponse(
          404,
          'ORDER_NOT_FOUND',
          `Order ${route.params.id} not found`,
          requestId
        );
      }
      return jsonResponse({ status: 200, body: order, requestId });
    }
    case 'listOrderTickets': {
      const order = demoStore.getOrder(route.params.id);
      if (!order) {
        return errorResponse(
          404,
          'ORDER_NOT_FOUND',
          `Order ${route.params.id} not found`,
          requestId
        );
      }
      const items = demoStore.listTicketsByOrder(route.params.id);
      return jsonResponse({
        status: 200,
        body: { items, total: items.length },
        requestId,
      });
    }
    case 'getTicket': {
      const ticket = demoStore.getTicket(route.params.id);
      if (!ticket) {
        return errorResponse(
          404,
          'TICKET_NOT_FOUND',
          `Ticket ${route.params.id} not found`,
          requestId
        );
      }
      return jsonResponse({ status: 200, body: ticket, requestId });
    }
    case 'verifyTicket': {
      const payload = demoStore.verifyTicket(route.params.id);
      if (!payload) {
        return errorResponse(
          404,
          'TICKET_NOT_FOUND',
          `Ticket ${route.params.id} not found`,
          requestId
        );
      }
      return jsonResponse({ status: 200, body: payload, requestId });
    }
    case 'checkInTicket': {
      const result = demoStore.checkInTicket(route.params.id);
      if (result === undefined) {
        return errorResponse(
          404,
          'TICKET_NOT_FOUND',
          `Ticket ${route.params.id} not found`,
          requestId
        );
      }
      if ('error' in result) {
        return errorResponse(400, 'CHECK_IN_REJECTED', result.error, requestId);
      }
      return jsonResponse({ status: 200, body: result, requestId });
    }
    default:
      return errorResponse(
        501,
        'NOT_IMPLEMENTED',
        `No labelled-demo handler for ${route.name}`,
        requestId
      );
  }
}