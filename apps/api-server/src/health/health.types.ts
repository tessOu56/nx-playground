export type HealthCheckName = 'database';

export type HealthSnapshot = {
  status: 'ok' | 'degraded';
  service: 'api-server';
  storage: 'postgres';
  checks?: Partial<Record<HealthCheckName, 'up' | 'down'>>;
};