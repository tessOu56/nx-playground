import { loadFixtureEvents } from '@nx-playground/api-fixtures';
import { NextResponse } from 'next/server';

import {
  CACHE_POLICY,
  cacheControlHeader,
} from '@/libs/http/cache-control';

export const dynamic = 'force-dynamic';

export async function GET() {
  const catalogEvents = loadFixtureEvents().filter(
    event => event.status !== 'draft'
  ).length;

  return NextResponse.json(
    {
      status: 'ok',
      service: 'event-portal',
      labelledDemo: true,
      catalogSource: 'api-fixtures',
      searchSource: process.env.DATABASE_URL?.trim() ? 'postgres' : 'sample',
      catalogEvents,
      fundsPath: false,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': cacheControlHeader(CACHE_POLICY.PUBLIC_HEALTH),
      },
    }
  );
}
