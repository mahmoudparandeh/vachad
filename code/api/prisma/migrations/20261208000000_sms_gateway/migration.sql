-- Additive transport audit. No message text or raw provider payload is stored.
CREATE TYPE "SmsCategory" AS ENUM ('LOGIN','MOBILE_NUMBER_CHANGE','CLUB_ENTRY','POOL_ENTRY','RECREATIONAL_CENTER_ENTRY','SYSTEM_NOTIFICATION');
CREATE TYPE "SmsAccountType" AS ENUM ('ADMIN','WEBSITE');
CREATE TYPE "SmsStatus" AS ENUM ('PENDING','SENDING','SENT','FAILED','UNKNOWN','SKIPPED');
CREATE TYPE "SmsAttemptStatus" AS ENUM ('STARTED','ACCEPTED','RETRYABLE_FAILURE','PERMANENT_FAILURE','UNKNOWN');
CREATE TYPE "SmsFailureKind" AS ENUM ('API','NETWORK','TIMEOUT','PERMANENT','AMBIGUOUS');

CREATE TABLE "sms_batches" (
  "id" UUID NOT NULL,
  "requested_by_id" UUID NOT NULL,
  "idempotency_key" VARCHAR(64) NOT NULL,
  "request_digest" VARCHAR(64) NOT NULL,
  "account_type" "SmsAccountType" NOT NULL,
  "category" "SmsCategory" NOT NULL,
  "message_length" INTEGER NOT NULL CHECK ("message_length" BETWEEN 1 AND 1800),
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "sms_batches_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sms_batches_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "sms_logs" (
  "id" UUID NOT NULL,
  "batch_id" UUID NOT NULL,
  "requested_user_id" UUID NOT NULL,
  "user_id" UUID,
  "website_user_id" UUID,
  "phone_snapshot" VARCHAR(32),
  "category" "SmsCategory" NOT NULL,
  "position" INTEGER NOT NULL CHECK ("position" BETWEEN 0 AND 99),
  "status" "SmsStatus" NOT NULL DEFAULT 'PENDING',
  "error_code" VARCHAR(64),
  "accepted_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "sms_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sms_logs_account_check" CHECK ("user_id" IS NULL OR "website_user_id" IS NULL),
  CONSTRAINT "sms_logs_acceptance_check" CHECK (("status" = 'SENT') = ("accepted_at" IS NOT NULL)),
  CONSTRAINT "sms_logs_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "sms_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "sms_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "sms_logs_website_user_id_fkey" FOREIGN KEY ("website_user_id") REFERENCES "website_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "sms_attempts" (
  "id" UUID NOT NULL,
  "sms_log_id" UUID NOT NULL,
  "provider" VARCHAR(40) NOT NULL,
  "sequence" INTEGER NOT NULL CHECK ("sequence" BETWEEN 1 AND 12),
  "status" "SmsAttemptStatus" NOT NULL DEFAULT 'STARTED',
  "failure_kind" "SmsFailureKind",
  "error_code" VARCHAR(64),
  "provider_message_id" VARCHAR(30),
  "finished_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "sms_attempts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sms_attempts_sms_log_id_fkey" FOREIGN KEY ("sms_log_id") REFERENCES "sms_logs"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "sms_batches_requested_by_id_idempotency_key_key" ON "sms_batches"("requested_by_id","idempotency_key");
CREATE INDEX "sms_batches_category_created_at_idx" ON "sms_batches"("category","created_at");
CREATE INDEX "sms_batches_deleted_at_idx" ON "sms_batches"("deleted_at");
CREATE UNIQUE INDEX "sms_logs_batch_id_requested_user_id_key" ON "sms_logs"("batch_id","requested_user_id");
CREATE UNIQUE INDEX "sms_logs_batch_id_position_key" ON "sms_logs"("batch_id","position");
CREATE INDEX "sms_logs_user_id_created_at_idx" ON "sms_logs"("user_id","created_at");
CREATE INDEX "sms_logs_website_user_id_created_at_idx" ON "sms_logs"("website_user_id","created_at");
CREATE INDEX "sms_logs_category_status_created_at_idx" ON "sms_logs"("category","status","created_at");
CREATE INDEX "sms_logs_status_created_at_idx" ON "sms_logs"("status","created_at");
CREATE INDEX "sms_logs_deleted_at_idx" ON "sms_logs"("deleted_at");
CREATE UNIQUE INDEX "sms_attempts_sms_log_id_sequence_key" ON "sms_attempts"("sms_log_id","sequence");
CREATE INDEX "sms_attempts_provider_status_created_at_idx" ON "sms_attempts"("provider","status","created_at");
CREATE INDEX "sms_attempts_deleted_at_idx" ON "sms_attempts"("deleted_at");

-- Add one dedicated grant through the established RBAC vocabulary, without
-- changing existing users, roles, permissions or grants.
INSERT INTO "permissions" ("id","name","slug","description","created_at","updated_at")
SELECT gen_random_uuid(),'ارسال پیامک','sms.send','ارسال پیامک به حساب‌های مجاز و مشاهده نتیجهٔ همان درخواست',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "permissions" WHERE "slug"='sms.send');
INSERT INTO "role_permissions" ("id","role_id","permission_id","created_at","updated_at")
SELECT gen_random_uuid(),r."id",p."id",CURRENT_TIMESTAMP,CURRENT_TIMESTAMP FROM "roles" r CROSS JOIN "permissions" p
WHERE r."slug"='super-admin' AND r."deleted_at" IS NULL AND r."status"=true AND p."slug"='sms.send' AND p."deleted_at" IS NULL
AND NOT EXISTS (SELECT 1 FROM "role_permissions" rp WHERE rp."role_id"=r."id" AND rp."permission_id"=p."id");
