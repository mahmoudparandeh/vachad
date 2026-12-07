-- Operational rollback only after deploying application code that no longer reads status.
-- Never run against an active issuer or rewrite _prisma_migrations history.
ALTER TABLE "roles" DROP COLUMN "status";
