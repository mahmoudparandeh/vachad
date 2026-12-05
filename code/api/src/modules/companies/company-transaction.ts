import type { Prisma } from '@/generated/prisma/client';

/** One resource lock shared by HTTP mutations and additive company seeding. */
export async function lockCompanies(tx: Prisma.TransactionClient): Promise<void> {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(1768124021::int, 5::int)`;
}
