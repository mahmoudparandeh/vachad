-- Copy every original assignment, including deleted/inactive accounts and roles.
-- Link eligibility is checked against its account and role at runtime.
INSERT INTO "user_roles" ("user_id", "role_id", "created_at", "updated_at")
SELECT "id", "role_id", "created_at", "updated_at" FROM "users"
ON CONFLICT ("user_id", "role_id") DO NOTHING;
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM users u LEFT JOIN user_roles ur
      ON ur.user_id=u.id AND ur.role_id=u.role_id
    WHERE ur.id IS NULL OR ur.deleted_at IS NOT NULL
  ) THEN RAISE EXCEPTION 'MULTI_ROLE_BACKFILL_INCOMPLETE'; END IF;
END $$;
