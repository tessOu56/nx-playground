import { describe, expect, it } from 'vitest';

import { queryClient } from './queryClient';

describe('queryClient defaults', () => {
  it('uses five-minute staleTime and thirty-minute gcTime', () => {
    const defaults = queryClient.getDefaultOptions().queries;
    expect(defaults?.staleTime).toBe(300_000);
    expect(defaults?.gcTime).toBe(1_800_000);
    expect(defaults?.refetchOnWindowFocus).toBe(false);
  });
});