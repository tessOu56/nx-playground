import type {
  DehydratedState,
  Query,
} from '@tanstack/react-query';

/** Only persist anonymous catalog reads — never orders, tickets, or bills. */
export function shouldPersistPortalQuery(query: Query): boolean {
  const root = query.queryKey[0];
  if (root === 'events' || root === 'event') {
    return true;
  }
  if (root === 'lineSettings') {
    return true;
  }
  return false;
}

export const PORTAL_QUERY_PERSIST_MAX_AGE_MS = 60 * 60 * 1000;

export const PORTAL_QUERY_DEFAULTS = {
  staleTime: 5 * 60 * 1000,
  gcTime: 30 * 60 * 1000,
} as const;

export type PortalDehydratedState = DehydratedState;