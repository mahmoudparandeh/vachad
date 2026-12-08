-- Emergency application rollback is SMS_ENABLED=false with the additive schema
-- retained. This optional schema rollback refuses to discard audit records.
BEGIN;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM sms_batches) OR EXISTS (SELECT 1 FROM sms_logs) OR EXISTS (SELECT 1 FROM sms_attempts) THEN
    RAISE EXCEPTION 'SMS audit is not empty; retain schema and disable SMS';
  END IF;
END $$;
DROP TABLE sms_attempts;
DROP TABLE sms_logs;
DROP TABLE sms_batches;
DROP TYPE "SmsFailureKind", "SmsAttemptStatus", "SmsStatus", "SmsAccountType", "SmsCategory";
-- Keep permission/grant history; disable the application until a reviewed
-- forward migration reconciles the Prisma journal. Never edit applied checksums.
COMMIT;
