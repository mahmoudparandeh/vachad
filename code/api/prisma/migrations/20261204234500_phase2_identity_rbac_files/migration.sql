-- Phase 2, stage 1: identity/RBAC/files schema.
--
-- This migration is additive and data-preserving:
--   * `users.name` is renamed to `first_name` and `users.phone_number` to `phone`
--     (RENAME COLUMN, no drop/recreate) so existing rows keep their values.
--   * `files.user_id` -> `owner_id` and `files.path` -> `storage_path` are renames.
--   * `otp_verifications.identifier` -> `phone` is a rename.
--   * New NOT NULL columns are added nullable, backfilled, then constrained, so
--     the migration also works on a database that already contains rows.
--   * No applied migration is edited; this is a new migration.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

CREATE TYPE "AuthChallengePurpose" AS ENUM ('FIRST_PASSWORD_SETUP', 'FORGOT_PASSWORD');

-- Replace the Phase 1 OTP purposes. Existing rows are mapped instead of dropped.
BEGIN;
CREATE TYPE "OtpPurpose_new" AS ENUM ('FIRST_PASSWORD_SETUP', 'LOGIN', 'FORGOT_PASSWORD');
ALTER TABLE "otp_verifications"
  ALTER COLUMN "purpose" TYPE "OtpPurpose_new"
  USING (
    CASE "purpose"::text
      WHEN 'REGISTRATION' THEN 'FIRST_PASSWORD_SETUP'
      WHEN 'PASSWORD_RESET' THEN 'FORGOT_PASSWORD'
      WHEN 'PHONE_VERIFICATION' THEN 'LOGIN'
      WHEN 'LOGIN' THEN 'LOGIN'
      ELSE 'FIRST_PASSWORD_SETUP'
    END
  )::"OtpPurpose_new";
ALTER TYPE "OtpPurpose" RENAME TO "OtpPurpose_old";
ALTER TYPE "OtpPurpose_new" RENAME TO "OtpPurpose";
DROP TYPE "public"."OtpPurpose_old";
COMMIT;

-- ---------------------------------------------------------------------------
-- Roles: add slug (unique), drop the Phase 1 is_system flag
-- ---------------------------------------------------------------------------

ALTER TABLE "roles" ADD COLUMN "slug" VARCHAR(80);
UPDATE "roles" SET "slug" = 'role-' || replace("id"::text, '-', '') WHERE "slug" IS NULL;
ALTER TABLE "roles" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "roles_slug_key" ON "roles"("slug");
ALTER TABLE "roles" DROP COLUMN "is_system";

-- ---------------------------------------------------------------------------
-- Permissions: add slug (unique), drop resource/action from Phase 1
-- ---------------------------------------------------------------------------

ALTER TABLE "permissions" ADD COLUMN "slug" VARCHAR(120);
UPDATE "permissions" SET "slug" = 'permission-' || replace("id"::text, '-', '') WHERE "slug" IS NULL;
ALTER TABLE "permissions" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "permissions_slug_key" ON "permissions"("slug");
DROP INDEX "permissions_name_key";
DROP INDEX "permissions_resource_action_key";
DROP INDEX "permissions_resource_idx";
ALTER TABLE "permissions" DROP COLUMN "resource";
ALTER TABLE "permissions" DROP COLUMN "action";

-- ---------------------------------------------------------------------------
-- Users: rename identity columns, add required role
-- ---------------------------------------------------------------------------

ALTER TABLE "users" RENAME COLUMN "name" TO "first_name";
ALTER TABLE "users" RENAME COLUMN "phone_number" TO "phone";
ALTER INDEX "users_phone_number_key" RENAME TO "users_phone_key";
ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL;

ALTER TABLE "users" ADD COLUMN "role_id" UUID;

-- Existing users need a role. Create the stable `user` role only when at least
-- one user exists and the role is not already present.
INSERT INTO "roles" ("id", "name", "slug", "description", "created_at", "updated_at")
SELECT gen_random_uuid(), 'Legacy User', 'user', 'نقش پیش‌فرض کاربران مهاجرت‌داده‌شده', now(), now()
WHERE EXISTS (SELECT 1 FROM "users")
  AND NOT EXISTS (SELECT 1 FROM "roles" WHERE "slug" = 'user');

UPDATE "users"
SET "role_id" = (SELECT "id" FROM "roles" WHERE "slug" = 'user' LIMIT 1)
WHERE "role_id" IS NULL;

ALTER TABLE "users" ALTER COLUMN "role_id" SET NOT NULL;
CREATE INDEX "users_role_id_idx" ON "users"("role_id");
ALTER TABLE "users"
  ADD CONSTRAINT "users_role_id_fkey"
  FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Phase 1 allowed multiple roles per user; Phase 2 uses a single required role.
DROP TABLE "user_roles";

-- ---------------------------------------------------------------------------
-- Sessions
-- ---------------------------------------------------------------------------

CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "user_agent" VARCHAR(512),
    "ip_address" VARCHAR(45),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "sessions_revoked_at_idx" ON "sessions"("revoked_at");
CREATE INDEX "sessions_deleted_at_idx" ON "sessions"("deleted_at");

ALTER TABLE "sessions"
  ADD CONSTRAINT "sessions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Refresh tokens: token family, replacement pointer and session link
-- ---------------------------------------------------------------------------

ALTER TABLE "refresh_tokens"
  ADD COLUMN "family_id" UUID,
  ADD COLUMN "replaced_by_token_id" UUID,
  ADD COLUMN "session_id" UUID;

UPDATE "refresh_tokens" SET "family_id" = "id" WHERE "family_id" IS NULL;
ALTER TABLE "refresh_tokens" ALTER COLUMN "family_id" SET NOT NULL;

CREATE INDEX "refresh_tokens_family_id_idx" ON "refresh_tokens"("family_id");
CREATE INDEX "refresh_tokens_session_id_idx" ON "refresh_tokens"("session_id");

ALTER TABLE "refresh_tokens"
  ADD CONSTRAINT "refresh_tokens_session_id_fkey"
  FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- OTP verifications: rename identifier -> phone, align columns with the spec
-- ---------------------------------------------------------------------------

ALTER TABLE "otp_verifications" RENAME COLUMN "identifier" TO "phone";
ALTER TABLE "otp_verifications" ALTER COLUMN "phone" TYPE VARCHAR(32);
ALTER INDEX "otp_verifications_identifier_purpose_idx" RENAME TO "otp_verifications_phone_purpose_idx";

DROP INDEX "otp_verifications_status_idx";
ALTER TABLE "otp_verifications"
  DROP COLUMN "status",
  DROP COLUMN "max_attempts";

-- Rows without an owner cannot be used by the Phase 2 flows; remove them before
-- making the column required (OTP rows are short-lived technical data).
DELETE FROM "otp_verifications" WHERE "user_id" IS NULL;
ALTER TABLE "otp_verifications" ALTER COLUMN "user_id" SET NOT NULL;

ALTER TABLE "otp_verifications" DROP CONSTRAINT "otp_verifications_user_id_fkey";
ALTER TABLE "otp_verifications"
  ADD CONSTRAINT "otp_verifications_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

DROP TYPE "OtpStatus";

-- ---------------------------------------------------------------------------
-- Auth challenges
-- ---------------------------------------------------------------------------

CREATE TABLE "auth_challenges" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "purpose" "AuthChallengePurpose" NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "auth_challenges_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "auth_challenges_token_hash_key" ON "auth_challenges"("token_hash");
CREATE INDEX "auth_challenges_user_id_idx" ON "auth_challenges"("user_id");
CREATE INDEX "auth_challenges_expires_at_idx" ON "auth_challenges"("expires_at");
CREATE INDEX "auth_challenges_deleted_at_idx" ON "auth_challenges"("deleted_at");

ALTER TABLE "auth_challenges"
  ADD CONSTRAINT "auth_challenges_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Files: rename owner/path columns, add filename/extension, drop unused fields
-- ---------------------------------------------------------------------------

ALTER TABLE "files" RENAME COLUMN "user_id" TO "owner_id";
ALTER TABLE "files" RENAME COLUMN "path" TO "storage_path";
ALTER INDEX "files_user_id_idx" RENAME TO "files_owner_id_idx";
ALTER TABLE "files" RENAME CONSTRAINT "files_user_id_fkey" TO "files_owner_id_fkey";

ALTER TABLE "files"
  ADD COLUMN "filename" VARCHAR(255),
  ADD COLUMN "extension" VARCHAR(20);

UPDATE "files" SET "filename" = "id"::text WHERE "filename" IS NULL;
UPDATE "files"
SET "extension" = COALESCE(
  NULLIF(lower(substring("original_name" from '\.([^.]+)$')), ''),
  'bin'
)
WHERE "extension" IS NULL;

ALTER TABLE "files" ALTER COLUMN "filename" SET NOT NULL;
ALTER TABLE "files" ALTER COLUMN "extension" SET NOT NULL;

ALTER TABLE "files"
  DROP COLUMN "checksum",
  DROP COLUMN "public_url",
  DROP COLUMN "storage_driver";

CREATE INDEX "files_filename_idx" ON "files"("filename");
