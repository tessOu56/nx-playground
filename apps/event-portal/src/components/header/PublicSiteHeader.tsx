'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { LocaleSwitcher } from './LocaleSwitcher';
import { PublicSiteAccount } from './PublicSiteAccount';

import { LineOfficialCta } from '@/components/line/LineOfficialCta';
import { demoCopy } from '@/libs/i18n/demo-copy';

function navClass(active: boolean) {
  return [
    'rounded-md px-1.5 py-1 text-xs font-medium sm:px-2 sm:text-sm',
    active
      ? 'bg-muted text-foreground'
      : 'text-foreground hover:bg-muted',
  ].join(' ');
}

export function PublicSiteHeader({ locale }: { locale: string }) {
  const pathname = usePathname() || `/${locale}`;
  const home = `/${locale}`;
  const events = `/${locale}/events`;
  const tickets = `/${locale}/orders`;
  const copy = demoCopy(locale);
  const onEvents = pathname === events || pathname.startsWith(`${events}/`);
  const onTickets = pathname === tickets || pathname.startsWith(`${tickets}/`);

  return (
    <header className='sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur'>
      <div className='mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2 sm:min-h-16 sm:px-4'>
        <Link
          href={home}
          className='min-w-0 truncate font-display text-sm font-semibold tracking-tight text-foreground sm:text-lg'
        >
          {copy.siteName}
        </Link>
        <nav
          className='flex min-w-0 flex-wrap items-center gap-0.5 text-sm sm:gap-2'
          aria-label={copy.mainNav}
        >
          <Link
            href={events}
            className={navClass(onEvents)}
            aria-current={onEvents ? 'page' : undefined}
          >
            {copy.navEvents}
          </Link>
          <Link
            href={tickets}
            className={navClass(onTickets)}
            aria-current={onTickets ? 'page' : undefined}
          >
            {copy.navTickets}
          </Link>
          <LineOfficialCta locale={locale} variant='nav' />
          <LocaleSwitcher locale={locale} />
          <PublicSiteAccount locale={locale} />
        </nav>
      </div>
    </header>
  );
}
