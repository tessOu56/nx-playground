import { EventStackStore } from '@nx-playground/api-fixtures';

import {
  CACHE_POLICY,
  type CachePolicy,
  jsonResponseHeaders,
} from '../http/cache-control';

let store: EventStackStore | undefined;

export function getLabelledDemoStore(): EventStackStore {
  store ??= new EventStackStore();
  return store;
}

export function resetLabelledDemoStore(): EventStackStore {
  store = new EventStackStore();
  return store;
}

function json(
  status: number,
  body: unknown,
  cacheControl: CachePolicy = CACHE_POLICY.NO_STORE
): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: jsonResponseHeaders(cacheControl),
  });
}

function match(
  method: string,
  pathname: string
): { name: string; params: Record<string, string> } | null {
  const eventsId = pathname.match(/^\/api\/events\/([^/]+)$/);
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

/**
 * Memory fixture BFF for the public labelled demo (catalog + registration, no payments).
 */
export async function handleLabelledDemoRequest(
  request: Request
): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  if (method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  const route = match(method, url.pathname);
  if (!route) {
    return json(404, {
      message: `labelled-demo has no ${method} ${url.pathname}`,
    });
  }

  const demoStore = getLabelledDemoStore();

  switch (route.name) {
    case 'listEvents':
      return json(
        200,
        demoStore.listEvents({
          status: url.searchParams.get('status') ?? undefined,
          region: url.searchParams.get('region') ?? undefined,
          page: url.searchParams.get('page')
            ? Number(url.searchParams.get('page'))
            : undefined,
          limit: url.searchParams.get('limit')
            ? Number(url.searchParams.get('limit'))
            : 50,
        }),
        CACHE_POLICY.PUBLIC_CATALOG
      );
    case 'getEvent': {
      const event = demoStore.getEvent(route.params.id);
      if (!event) {
        return json(404, { message: `Event ${route.params.id} not found` });
      }
      return json(200, event, CACHE_POLICY.PUBLIC_CATALOG);
    }
    case 'listOrders':
      return json(
        200,
        demoStore.listOrders({
          userId: url.searchParams.get('userId') ?? undefined,
          page: url.searchParams.get('page')
            ? Number(url.searchParams.get('page'))
            : undefined,
          limit: url.searchParams.get('limit')
            ? Number(url.searchParams.get('limit'))
            : undefined,
        })
      );
    case 'createOrder': {
      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      const created = demoStore.createOrder({
        eventId: String(body.eventId ?? ''),
        userId: body.userId as string | undefined,
        status: body.status as string | undefined,
        data: body.data as Record<string, unknown> | undefined,
        issueTickets: body.issueTickets === true,
      });
      if ('error' in created) {
        return json(400, { message: created.error });
      }
      return json(201, created);
    }
    case 'getOrder': {
      const order = demoStore.getOrder(route.params.id);
      if (!order) {
        return json(404, { message: `Order ${route.params.id} not found` });
      }
      return json(200, order);
    }
    case 'confirmOrder': {
      const order = demoStore.confirmOrder(route.params.id);
      if (!order) {
        return json(404, { message: `Order ${route.params.id} not found` });
      }
      return json(200, order);
    }
    case 'listOrderTickets': {
      const order = demoStore.getOrder(route.params.id);
      if (!order) {
        return json(404, { message: `Order ${route.params.id} not found` });
      }
      const items = demoStore.listTicketsByOrder(route.params.id);
      return json(200, { items, total: items.length });
    }
    case 'getTicket': {
      const ticket = demoStore.getTicket(route.params.id);
      if (!ticket) {
        return json(404, { message: `Ticket ${route.params.id} not found` });
      }
      return json(200, ticket);
    }
    case 'verifyTicket': {
      const payload = demoStore.verifyTicket(route.params.id);
      if (!payload) {
        return json(404, { message: `Ticket ${route.params.id} not found` });
      }
      return json(200, payload);
    }
    case 'checkInTicket': {
      const result = demoStore.checkInTicket(route.params.id);
      if (result === undefined) {
        return json(404, { message: `Ticket ${route.params.id} not found` });
      }
      if ('error' in result) {
        return json(400, { message: result.error });
      }
      return json(200, result);
    }
    default:
      return json(501, { message: `No labelled-demo handler for ${route.name}` });
  }
}