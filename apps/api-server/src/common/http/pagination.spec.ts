import { normalizePagination } from './pagination';

describe('normalizePagination', () => {
  it('defaults page and limit', () => {
    expect(normalizePagination(undefined, undefined)).toEqual({
      page: 1,
      limit: 10,
      skip: 0,
    });
  });

  it('clamps limit to max 100', () => {
    expect(normalizePagination(1, 500).limit).toBe(100);
  });

  it('floors invalid page to 1', () => {
    expect(normalizePagination(-3, 5)).toEqual({
      page: 1,
      limit: 5,
      skip: 0,
    });
  });

  it('computes skip for later pages', () => {
    expect(normalizePagination(3, 20)).toEqual({
      page: 3,
      limit: 20,
      skip: 40,
    });
  });
});