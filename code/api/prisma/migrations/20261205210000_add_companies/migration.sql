CREATE TYPE "CompanyType" AS ENUM ('TYPE_1', 'TYPE_2', 'TYPE_3', 'TYPE_4');

CREATE TABLE "companies" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "type" "CompanyType" NOT NULL,
    "parent_id" UUID,
    "phone" VARCHAR(32),
    "status" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "companies_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "companies_type_parent_check" CHECK (("type" = 'TYPE_1' AND "parent_id" IS NULL) OR ("type" <> 'TYPE_1' AND "parent_id" IS NOT NULL)),
    CONSTRAINT "companies_not_self_parent_check" CHECK ("parent_id" IS DISTINCT FROM "id"),
    CONSTRAINT "companies_name_nonempty_check" CHECK (length(btrim("name")) > 0)
);

CREATE TABLE "company_representatives" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "company_representatives_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "companies_name_idx" ON "companies"("name");
CREATE INDEX "companies_type_idx" ON "companies"("type");
CREATE INDEX "companies_parent_id_idx" ON "companies"("parent_id");
CREATE INDEX "companies_status_idx" ON "companies"("status");
CREATE INDEX "companies_deleted_at_idx" ON "companies"("deleted_at");
CREATE UNIQUE INDEX "company_representatives_company_id_user_id_key" ON "company_representatives"("company_id", "user_id");
CREATE INDEX "company_representatives_company_id_idx" ON "company_representatives"("company_id");
CREATE INDEX "company_representatives_user_id_idx" ON "company_representatives"("user_id");
CREATE INDEX "company_representatives_deleted_at_idx" ON "company_representatives"("deleted_at");
ALTER TABLE "companies" ADD CONSTRAINT "companies_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "company_representatives" ADD CONSTRAINT "company_representatives_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "company_representatives" ADD CONSTRAINT "company_representatives_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
