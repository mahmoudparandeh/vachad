-- Manual rollback only before company data is written. Never run as a deployment.
BEGIN;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM companies) OR EXISTS (SELECT 1 FROM company_representatives) THEN
    RAISE EXCEPTION 'Company rollback refused: retain company data and deploy a forward correction';
  END IF;
END $$;
DROP TABLE company_representatives;
DROP TABLE companies;
DROP TYPE "CompanyType";
COMMIT;
