import { track } from './analytics';

describe('analytics', () => {
  it('no-ops track when no provider is initialized', () => {
    expect(() => track('demo')).not.toThrow();
  });
});
