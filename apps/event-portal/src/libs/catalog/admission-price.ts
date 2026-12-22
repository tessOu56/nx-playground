export type AdmissionFilter = '' | 'free';

const FREE_PREFIX = /^(free|免費|無料)/i;
const PAID_AMOUNT = /(?:nt\$|\$|¥|￥)\s*\d|\d[\d,]*\s*(?:元|円)/i;

/** True only when the published price is free, including a free prefix with no paid amount. */
export function isFreeAdmission(input: {
  priceText?: string | null;
  price?: number;
  hasTicketPrices?: boolean;
}): boolean {
  const text = input.priceText?.trim() ?? '';
  if (text) {
    return FREE_PREFIX.test(text) && !PAID_AMOUNT.test(text);
  }
  return input.hasTicketPrices === true && input.price === 0;
}

export function parseAdmissionFilter(
  value: string | null | undefined
): AdmissionFilter {
  return value?.trim() === 'free' ? 'free' : '';
}
