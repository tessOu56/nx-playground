import type { Event } from '@/types';

export type IsoCurrency = 'TWD' | 'JPY';

const CURRENCY_SET = new Set<string>(['TWD', 'JPY']);

export function parseIsoCurrency(raw: unknown): IsoCurrency | undefined {
  if (typeof raw !== 'string') return undefined;
  const code = raw.trim().toUpperCase();
  return CURRENCY_SET.has(code) ? (code as IsoCurrency) : undefined;
}

export function resolveEventCurrency(input: {
  currency?: unknown;
  region?: Event['region'];
  data?: Record<string, unknown>;
}): IsoCurrency {
  const fromRoot = parseIsoCurrency(input.currency);
  if (fromRoot) return fromRoot;
  const data = input.data;
  if (data) {
    const fromData = parseIsoCurrency(data.currency);
    if (fromData) return fromData;
  }
  if (input.region === 'TOKYO') return 'JPY';
  return 'TWD';
}

function intlLocale(locale: string | undefined): string {
  if (locale === 'en') return 'en';
  if (locale === 'ja') return 'ja-JP';
  return 'zh-TW';
}

export function formatMoney(
  amount: number,
  currency: IsoCurrency,
  locale: string | undefined,
  options?: { minimumFractionDigits?: number }
): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: 'currency',
    currency,
    minimumFractionDigits: options?.minimumFractionDigits ?? 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Catalog card / detail header — optional English “From” prefix. */
export function formatMoneyFrom(
  amount: number,
  currency: IsoCurrency,
  locale: string | undefined
): string {
  const formatted = formatMoney(amount, currency, locale);
  if (locale === 'en') return `From ${formatted}`;
  if (locale === 'ja') return `${formatted}〜`;
  return `${formatted} 起`;
}

export function formatPayOnSiteNote(
  amount: number,
  currency: IsoCurrency,
  locale: string | undefined
): string {
  return formatMoney(amount, currency, locale);
}