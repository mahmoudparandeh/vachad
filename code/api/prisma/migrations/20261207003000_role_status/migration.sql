-- Additive: all existing role records remain eligible by default.
ALTER TABLE "roles" ADD COLUMN "status" BOOLEAN NOT NULL DEFAULT true;
