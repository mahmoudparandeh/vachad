-- Deliberately outside prisma/migrations: ordinary migrate deploy CANNOT drop identity columns.
-- Only the controlled runner stages this migration after external preservation verification.
BEGIN;
LOCK TABLE users IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN
 IF current_setting('vachad.identity_contract_gate',true) IS DISTINCT FROM 'preservation-verified' THEN
  RAISE EXCEPTION 'Identity contract refused: controlled preservation gate is required';
 END IF;
 IF EXISTS(SELECT 1 FROM users u LEFT JOIN persons p ON p.id=u.person_id WHERE p.id IS NULL
  OR ROW(p.first_name,p.last_name,p.national_code,p.phone,p.created_at,p.updated_at,p.deleted_at)
  IS DISTINCT FROM ROW(u.first_name,u.last_name,u.national_code,u.phone,u.created_at,u.updated_at,u.deleted_at)) THEN
  RAISE EXCEPTION 'Identity contract refused: identity preservation mismatch';
 END IF;
END $$;
ALTER TABLE users DROP COLUMN first_name, DROP COLUMN last_name, DROP COLUMN national_code, DROP COLUMN phone;
COMMIT;
