-- Additive only. Existing accounts and authentication rows are not updated.
ALTER TYPE "AuthChallengePurpose" ADD VALUE IF NOT EXISTS 'ROLE_SELECTION';
CREATE TABLE "user_roles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "role_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "user_roles_user_id_role_id_key" ON "user_roles"("user_id", "role_id");
CREATE INDEX "user_roles_role_id_idx" ON "user_roles"("role_id");
CREATE INDEX "user_roles_deleted_at_idx" ON "user_roles"("deleted_at");
ALTER TABLE "sessions" ADD COLUMN "active_role_id" UUID;
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_active_role_id_fkey" FOREIGN KEY ("active_role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_website_role_context_check" CHECK ("website_user_id" IS NULL OR "active_role_id" IS NULL);
CREATE INDEX "sessions_active_role_id_idx" ON "sessions"("active_role_id");
ALTER TABLE "auth_challenges" ADD COLUMN "session_id" UUID;
ALTER TABLE "auth_challenges" ADD CONSTRAINT "auth_challenges_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "auth_challenges" ADD CONSTRAINT "auth_challenges_role_context_check" CHECK (("purpose"::text <> 'ROLE_SELECTION' AND "session_id" IS NULL) OR ("purpose"::text = 'ROLE_SELECTION' AND "user_id" IS NOT NULL AND "website_user_id" IS NULL));
CREATE INDEX "auth_challenges_session_id_idx" ON "auth_challenges"("session_id");
