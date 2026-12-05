-- Additive only. Existing tables and migration history remain untouched.
-- Keep display casing; compare names using exactly ECMAScript whitespace
-- collapse/trim plus PostgreSQL lower(). Deleted names remain reserved.
CREATE FUNCTION reference_normalized_name(value TEXT) RETURNS TEXT
LANGUAGE SQL IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT lower(btrim(regexp_replace(
    translate(value, U&'\0009\000A\000B\000C\000D\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF', repeat(' ', 24)),
    ' +', ' ', 'g'
  )))
$$;

CREATE TABLE "cities" (
  "id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "parent_id" UUID,
  "status" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "cities_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "cities_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "cities_name_nonempty_check" CHECK (reference_normalized_name("name") <> ''),
  CONSTRAINT "cities_not_self_parent_check" CHECK ("parent_id" <> "id")
);
CREATE INDEX "cities_name_idx" ON "cities"("name");
CREATE INDEX "cities_parent_id_idx" ON "cities"("parent_id");
CREATE INDEX "cities_status_idx" ON "cities"("status");
CREATE INDEX "cities_deleted_at_idx" ON "cities"("deleted_at");
CREATE UNIQUE INDEX "cities_root_name_key" ON "cities" (reference_normalized_name("name")) WHERE "parent_id" IS NULL;
CREATE UNIQUE INDEX "cities_sibling_name_key" ON "cities" ("parent_id", reference_normalized_name("name")) WHERE "parent_id" IS NOT NULL;

CREATE TABLE "units" (
  "id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "parent_id" UUID,
  "status" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "units_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "units_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "units_name_nonempty_check" CHECK (reference_normalized_name("name") <> ''),
  CONSTRAINT "units_not_self_parent_check" CHECK ("parent_id" <> "id")
);
CREATE INDEX "units_name_idx" ON "units"("name");
CREATE INDEX "units_parent_id_idx" ON "units"("parent_id");
CREATE INDEX "units_status_idx" ON "units"("status");
CREATE INDEX "units_deleted_at_idx" ON "units"("deleted_at");
CREATE UNIQUE INDEX "units_root_name_key" ON "units" (reference_normalized_name("name")) WHERE "parent_id" IS NULL;
CREATE UNIQUE INDEX "units_sibling_name_key" ON "units" ("parent_id", reference_normalized_name("name")) WHERE "parent_id" IS NOT NULL;

CREATE TABLE "positions" (
  "id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "parent_id" UUID,
  "status" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "positions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "positions_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "positions"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "positions_name_nonempty_check" CHECK (reference_normalized_name("name") <> ''),
  CONSTRAINT "positions_not_self_parent_check" CHECK ("parent_id" <> "id")
);
CREATE INDEX "positions_name_idx" ON "positions"("name");
CREATE INDEX "positions_parent_id_idx" ON "positions"("parent_id");
CREATE INDEX "positions_status_idx" ON "positions"("status");
CREATE INDEX "positions_deleted_at_idx" ON "positions"("deleted_at");
CREATE UNIQUE INDEX "positions_root_name_key" ON "positions" (reference_normalized_name("name")) WHERE "parent_id" IS NULL;
CREATE UNIQUE INDEX "positions_sibling_name_key" ON "positions" ("parent_id", reference_normalized_name("name")) WHERE "parent_id" IS NOT NULL;

CREATE TABLE "fields_of_study" (
  "id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "parent_id" UUID,
  "status" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "fields_of_study_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "fields_of_study_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "fields_of_study"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "fields_of_study_name_nonempty_check" CHECK (reference_normalized_name("name") <> ''),
  CONSTRAINT "fields_of_study_not_self_parent_check" CHECK ("parent_id" <> "id")
);
CREATE INDEX "fields_of_study_name_idx" ON "fields_of_study"("name");
CREATE INDEX "fields_of_study_parent_id_idx" ON "fields_of_study"("parent_id");
CREATE INDEX "fields_of_study_status_idx" ON "fields_of_study"("status");
CREATE INDEX "fields_of_study_deleted_at_idx" ON "fields_of_study"("deleted_at");
CREATE UNIQUE INDEX "fields_of_study_root_name_key" ON "fields_of_study" (reference_normalized_name("name")) WHERE "parent_id" IS NULL;
CREATE UNIQUE INDEX "fields_of_study_sibling_name_key" ON "fields_of_study" ("parent_id", reference_normalized_name("name")) WHERE "parent_id" IS NOT NULL;
