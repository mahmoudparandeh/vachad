-- Additive only: old UUIDs, links and microsecond timestamps are unchanged.
CREATE TYPE "PersonnelStatus" AS ENUM ('UNDER_REVIEW', 'APPROVED', 'REJECTED');
ALTER TABLE "personnel_profiles"
  ADD COLUMN "city_id" UUID,
  ADD COLUMN "unit_id" UUID,
  ADD COLUMN "position_id" UUID,
  ADD COLUMN "field_id" UUID,
  ADD COLUMN "status" "PersonnelStatus" NOT NULL DEFAULT 'UNDER_REVIEW',
  ADD COLUMN "organizational_status" "PersonnelStatus" NOT NULL DEFAULT 'UNDER_REVIEW';
CREATE INDEX "personnel_profiles_city_id_idx" ON "personnel_profiles"("city_id");
CREATE INDEX "personnel_profiles_unit_id_idx" ON "personnel_profiles"("unit_id");
CREATE INDEX "personnel_profiles_position_id_idx" ON "personnel_profiles"("position_id");
CREATE INDEX "personnel_profiles_field_id_idx" ON "personnel_profiles"("field_id");
CREATE INDEX "personnel_profiles_status_idx" ON "personnel_profiles"("status");
CREATE INDEX "personnel_profiles_organizational_status_idx" ON "personnel_profiles"("organizational_status");
ALTER TABLE "personnel_profiles"
  ADD CONSTRAINT "personnel_profiles_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "personnel_profiles_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "personnel_profiles_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "personnel_profiles_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "fields"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
