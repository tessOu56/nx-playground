import type { PrismaClient } from '@prisma/client';

export async function pingPostgres(
  prisma: Pick<PrismaClient, '$queryRaw'>
): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}