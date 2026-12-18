import { pingPostgres } from './postgres-ping';

describe('pingPostgres', () => {
  it('returns true when SELECT 1 succeeds', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    };
    await expect(pingPostgres(prisma)).resolves.toBe(true);
  });

  it('returns false when query throws', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('connection refused')),
    };
    await expect(pingPostgres(prisma)).resolves.toBe(false);
  });
});