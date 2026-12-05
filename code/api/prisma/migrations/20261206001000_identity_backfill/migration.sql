-- BACKFILL ONLY. Any invalid/conflicting legacy row aborts this transaction.
BEGIN;
LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE;
DO $$ DECLARE r RECORD; total INTEGER; remainder INTEGER; BEGIN
 IF EXISTS(SELECT 1 FROM users GROUP BY national_code HAVING count(*)>1)
 OR EXISTS(SELECT 1 FROM users GROUP BY phone HAVING count(*)>1) THEN
  RAISE EXCEPTION 'Identity backfill refused: duplicate identifiers; run private preflight';
 END IF;
 FOR r IN SELECT id,first_name,last_name,national_code,phone FROM users LOOP
  IF r.first_name IS NULL OR r.last_name IS NULL OR length(btrim(r.first_name))=0 OR length(btrim(r.last_name))=0 THEN
   RAISE EXCEPTION 'Identity backfill refused: id=% reason=MISSING_NAME',r.id;
  END IF;
  IF r.national_code IS NULL OR r.national_code !~ '^[0-9]{10}$' OR r.national_code ~ '^([0-9])\1{9}$' THEN
   RAISE EXCEPTION 'Identity backfill refused: id=% reason=INVALID_NATIONAL_CODE',r.id;
  END IF;
  SELECT sum(substr(r.national_code,n,1)::integer*(11-n)) INTO total FROM generate_series(1,9) n;
  remainder := total % 11;
  IF substr(r.national_code,10,1)::integer <> (CASE WHEN remainder<2 THEN remainder ELSE 11-remainder END) THEN
   RAISE EXCEPTION 'Identity backfill refused: id=% reason=INVALID_NATIONAL_CODE',r.id;
  END IF;
  IF r.phone IS NULL OR r.phone !~ '^09[0-9]{9}$' THEN
   RAISE EXCEPTION 'Identity backfill refused: id=% reason=INVALID_PHONE',r.id;
  END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM users u JOIN persons p ON p.national_code=u.national_code
  WHERE ROW(p.first_name,p.last_name,p.phone,p.created_at,p.updated_at,p.deleted_at)
   IS DISTINCT FROM ROW(u.first_name,u.last_name,u.phone,u.created_at,u.updated_at,u.deleted_at))
 OR EXISTS(SELECT 1 FROM users u JOIN persons p ON p.id=u.person_id WHERE p.national_code<>u.national_code) THEN
  RAISE EXCEPTION 'Identity backfill refused: existing Person mismatch; run private preflight';
 END IF;
END $$;
INSERT INTO persons(id,first_name,last_name,national_code,phone,created_at,updated_at,deleted_at)
 SELECT gen_random_uuid(),u.first_name,u.last_name,u.national_code,u.phone,u.created_at,u.updated_at,u.deleted_at
 FROM users u WHERE NOT EXISTS(SELECT 1 FROM persons p WHERE p.national_code=u.national_code);
-- Raw SQL intentionally preserves users.updated_at down to PostgreSQL microseconds.
UPDATE users u SET person_id=p.id FROM persons p WHERE p.national_code=u.national_code AND u.person_id IS NULL;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM users u LEFT JOIN persons p ON p.id=u.person_id WHERE p.id IS NULL
  OR ROW(p.first_name,p.last_name,p.national_code,p.phone,p.created_at,p.updated_at,p.deleted_at)
  IS DISTINCT FROM ROW(u.first_name,u.last_name,u.national_code,u.phone,u.created_at,u.updated_at,u.deleted_at)) THEN
  RAISE EXCEPTION 'Identity backfill validation failed; transaction rolled back';
 END IF;
END $$;
COMMIT;
