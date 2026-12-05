-- The previous migration was already applied to the isolated test database.
-- Rename in place: preserve every UUID, parent link, timestamp and deleted row.
ALTER TABLE "fields_of_study" RENAME TO "fields";
ALTER TABLE "fields" RENAME CONSTRAINT "fields_of_study_pkey" TO "fields_pkey";
ALTER TABLE "fields" RENAME CONSTRAINT "fields_of_study_parent_id_fkey" TO "fields_parent_id_fkey";
ALTER TABLE "fields" RENAME CONSTRAINT "fields_of_study_name_nonempty_check" TO "fields_name_nonempty_check";
ALTER TABLE "fields" RENAME CONSTRAINT "fields_of_study_not_self_parent_check" TO "fields_not_self_parent_check";
ALTER INDEX "fields_of_study_name_idx" RENAME TO "fields_name_idx";
ALTER INDEX "fields_of_study_parent_id_idx" RENAME TO "fields_parent_id_idx";
ALTER INDEX "fields_of_study_status_idx" RENAME TO "fields_status_idx";
ALTER INDEX "fields_of_study_deleted_at_idx" RENAME TO "fields_deleted_at_idx";
ALTER INDEX "fields_of_study_root_name_key" RENAME TO "fields_root_name_key";
ALTER INDEX "fields_of_study_sibling_name_key" RENAME TO "fields_sibling_name_key";

-- Preserve permission IDs and assignments on databases seeded before the rename.
-- On a fresh installation these rows do not yet exist; the seed creates fields.*.
UPDATE "permissions" SET "slug" = replace("slug", 'fields-of-study.', 'fields.'), "updated_at" = CURRENT_TIMESTAMP
WHERE "slug" IN ('fields-of-study.create', 'fields-of-study.read', 'fields-of-study.update', 'fields-of-study.delete');
