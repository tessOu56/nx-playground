import { Injectable } from '@nestjs/common';

import { pingPostgres } from '../common/http/postgres-ping';
import { PrismaService } from '../common/prisma/prisma.service';

import type { HealthSnapshot } from './health.types';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  liveness(): HealthSnapshot {
    return {
      status: 'ok',
      service: 'api-server',
      storage: 'postgres',
    };
  }

  async readiness(): Promise<HealthSnapshot> {
    const databaseUp = await pingPostgres(this.prisma);
    return {
      status: databaseUp ? 'ok' : 'degraded',
      service: 'api-server',
      storage: 'postgres',
      checks: { database: databaseUp ? 'up' : 'down' },
    };
  }

  isReady(snapshot: HealthSnapshot): boolean {
    return snapshot.checks?.database === 'up';
  }
}