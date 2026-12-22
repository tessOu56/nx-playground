import type { EventStackOrder } from '@nx-playground/api-client/event-stack';

function updatedAtMs(order: EventStackOrder): number {
  const parsed = Date.parse(order.updatedAt || order.createdAt);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** Keep the newer copy of each order, then list newest first. */
export function mergeDemoOrders(
  remote: EventStackOrder[],
  local: EventStackOrder[]
): EventStackOrder[] {
  const byId = new Map<string, EventStackOrder>();
  for (const order of [...remote, ...local]) {
    const previous = byId.get(order.id);
    if (!previous || updatedAtMs(order) >= updatedAtMs(previous)) {
      byId.set(order.id, order);
    }
  }
  return [...byId.values()].sort((left, right) => {
    const created = Date.parse(right.createdAt) - Date.parse(left.createdAt);
    if (created !== 0) return created;
    return right.id.localeCompare(left.id);
  });
}
