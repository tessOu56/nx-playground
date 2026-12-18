import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { HealthService } from './health.service';
import type { HealthSnapshot } from './health.types';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Liveness — process is up (no dependency probes)' })
  @ApiResponse({ status: 200, description: 'Service process is running' })
  liveness(): HealthSnapshot {
    return this.health.liveness();
  }

  @Get('ready')
  @ApiOperation({
    summary: 'Readiness — Postgres reachable via Prisma ($queryRaw SELECT 1)',
  })
  @ApiResponse({ status: 200, description: 'Ready to serve traffic' })
  @ApiResponse({ status: 503, description: 'Dependency check failed' })
  async readiness(): Promise<HealthSnapshot> {
    const snapshot = await this.health.readiness();
    if (!this.health.isReady(snapshot)) {
      throw new ServiceUnavailableException(snapshot);
    }
    return snapshot;
  }
}