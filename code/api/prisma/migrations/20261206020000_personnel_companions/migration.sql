-- Independent employment companions; identity is referenced, never duplicated.
CREATE TYPE "CompanionRelationship" AS ENUM ('CHILD', 'FATHER', 'MOTHER', 'SPOUSE');
CREATE TABLE "personnel_companions" (
  "id" UUID NOT NULL,
  "parent_id" UUID NOT NULL,
  "person_id" UUID NOT NULL,
  "city_id" UUID,
  "relationship" "CompanionRelationship" NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "personnel_companions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "personnel_companions_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "personnel_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "personnel_companions_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "personnel_companions_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "personnel_companions_parent_id_idx" ON "personnel_companions"("parent_id");
CREATE INDEX "personnel_companions_person_id_idx" ON "personnel_companions"("person_id");
CREATE INDEX "personnel_companions_city_id_idx" ON "personnel_companions"("city_id");
CREATE INDEX "personnel_companions_deleted_at_idx" ON "personnel_companions"("deleted_at");
