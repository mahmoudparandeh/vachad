import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma 7 configuration.
 *
 * The datasource URL lives here (not in schema.prisma) since Prisma ORM 7.
 * For `prisma generate` during a Docker build there is no database yet, so a
 * syntactically valid placeholder is used only when DATABASE_URL is absent.
 * `prisma migrate deploy` in the container always receives the real value from
 * the environment.
 */
const databaseUrl =
  process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/vachad';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: databaseUrl,
    // Used by `prisma migrate dev` / `prisma migrate diff` to replay migrations.
    ...(process.env.SHADOW_DATABASE_URL
      ? { shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL }
      : {}),
  },
});
