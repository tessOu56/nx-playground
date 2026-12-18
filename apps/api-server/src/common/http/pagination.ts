export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export type NormalizedPagination = {
  page: number;
  limit: number;
  skip: number;
};

/** Clamps list query `page` / `limit` to safe, bounded integers for Prisma skip/take. */
export function normalizePagination(
  page?: number | string,
  limit?: number | string,
  options?: { defaultLimit?: number; maxLimit?: number }
): NormalizedPagination {
  const defaultLimit = options?.defaultLimit ?? DEFAULT_PAGE_SIZE;
  const maxLimit = options?.maxLimit ?? MAX_PAGE_SIZE;
  const pageNum = Math.max(1, Math.floor(Number(page)) || DEFAULT_PAGE);
  const limitNum = Math.min(
    maxLimit,
    Math.max(1, Math.floor(Number(limit)) || defaultLimit)
  );
  const skip = (pageNum - 1) * limitNum;
  return { page: pageNum, limit: limitNum, skip };
}