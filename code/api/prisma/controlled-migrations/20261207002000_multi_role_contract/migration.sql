BEGIN;
DO $$ BEGIN
  IF current_setting('vachad.multi_role_contract_gate', true) IS DISTINCT FROM 'preservation-verified'
    THEN RAISE EXCEPTION 'Multi-role contract requires controlled preservation gate'; END IF;
  IF EXISTS (
    SELECT 1 FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id AND ur.role_id=u.role_id
    WHERE u.role_id IS NOT NULL AND (ur.id IS NULL OR ur.deleted_at IS NOT NULL)
  ) THEN RAISE EXCEPTION 'MULTI_ROLE_BACKFILL_INCOMPLETE'; END IF;
END $$;
ALTER TABLE "users" DROP CONSTRAINT "users_role_id_fkey";
DROP INDEX "users_role_id_idx";
ALTER TABLE "users" DROP COLUMN "role_id";
COMMIT;
