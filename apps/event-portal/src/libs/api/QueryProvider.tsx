'use client';

import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import {
  QueryClient,
  QueryClientProvider,
  HydrationBoundary,
  type DehydratedState,
} from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { type ReactNode, useState } from 'react';

import {
  PORTAL_QUERY_DEFAULTS,
  PORTAL_QUERY_PERSIST_MAX_AGE_MS,
  shouldPersistPortalQuery,
} from './query-persist';

interface QueryProviderProps {
  children: ReactNode;
  dehydratedState?: DehydratedState;
}

function createPortalQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: PORTAL_QUERY_DEFAULTS.staleTime,
        gcTime: PORTAL_QUERY_DEFAULTS.gcTime,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function QueryProvider({
  children,
  dehydratedState,
}: QueryProviderProps) {
  const [queryClient] = useState(createPortalQueryClient);
  const [persister] = useState(() =>
    typeof window === 'undefined'
      ? undefined
      : createSyncStoragePersister({
          storage: window.sessionStorage,
          key: 'nx-event-portal-rq',
        })
  );

  const content = dehydratedState ? (
    <HydrationBoundary state={dehydratedState}>{children}</HydrationBoundary>
  ) : (
    children
  );

  if (!persister) {
    return (
      <QueryClientProvider client={queryClient}>
        {content}
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    );
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: PORTAL_QUERY_PERSIST_MAX_AGE_MS,
        dehydrateOptions: {
          shouldDehydrateQuery: query => shouldPersistPortalQuery(query),
        },
      }}
    >
      {content}
      <ReactQueryDevtools initialIsOpen={false} />
    </PersistQueryClientProvider>
  );
}