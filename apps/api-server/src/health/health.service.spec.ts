import { HealthService } from './health.service';

describe('HealthService', () => {
  const prisma = { $queryRaw: jest.fn() };
  const health = new HealthService(prisma as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('liveness never touches the database', () => {
    expect(health.liveness()).toEqual({
      status: 'ok',
      service: 'api-server',
      storage: 'postgres',
    });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('readiness reports database up', async () => {
    prisma.$queryRaw.mockResolvedValue([1]);
    await expect(health.readiness()).resolves.toEqual({
      status: 'ok',
      service: 'api-server',
      storage: 'postgres',
      checks: { database: 'up' },
    });
  });

  it('readiness reports degraded when ping fails', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('down'));
    const snapshot = await health.readiness();
    expect(snapshot.status).toBe('degraded');
    expect(snapshot.checks).toEqual({ database: 'down' });
    expect(health.isReady(snapshot)).toBe(false);
  });
});