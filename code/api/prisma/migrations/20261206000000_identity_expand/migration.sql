-- EXPAND ONLY. No legacy identity/auth values are changed. Contract is outside this directory.
BEGIN;
CREATE TYPE "PersonGender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'NOT_SPECIFIED');
CREATE TABLE persons (
 id UUID PRIMARY KEY, first_name VARCHAR(120) NOT NULL, last_name VARCHAR(120) NOT NULL,
 national_code VARCHAR(10) NOT NULL UNIQUE, father_name VARCHAR(120), phone VARCHAR(32) UNIQUE,
 gender "PersonGender", birth_date DATE,
 created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ(6) NOT NULL, deleted_at TIMESTAMPTZ(6),
 CONSTRAINT persons_national_code_check CHECK (national_code ~ '^[0-9]{10}$'),
 CONSTRAINT persons_names_check CHECK (length(btrim(first_name))>0 AND length(btrim(last_name))>0)
);
CREATE INDEX persons_deleted_at_idx ON persons(deleted_at);
ALTER TABLE users ADD COLUMN person_id UUID UNIQUE REFERENCES persons(id) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE website_users (
 id UUID PRIMARY KEY, person_id UUID NOT NULL UNIQUE REFERENCES persons(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 password VARCHAR(255), status "UserStatus" NOT NULL DEFAULT 'ACTIVE',
 created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ(6) NOT NULL, deleted_at TIMESTAMPTZ(6)
);
CREATE INDEX website_users_status_idx ON website_users(status);
CREATE INDEX website_users_deleted_at_idx ON website_users(deleted_at);
CREATE TABLE personnel_profiles (
 id UUID PRIMARY KEY, person_id UUID NOT NULL REFERENCES persons(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 personnel_code VARCHAR(50) NOT NULL,
 created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ(6) NOT NULL, deleted_at TIMESTAMPTZ(6),
 CONSTRAINT personnel_profiles_company_id_personnel_code_key UNIQUE(company_id,personnel_code),
 CONSTRAINT personnel_profiles_code_check CHECK(length(btrim(personnel_code))>0)
);
CREATE INDEX personnel_profiles_person_id_idx ON personnel_profiles(person_id);
CREATE INDEX personnel_profiles_company_id_idx ON personnel_profiles(company_id);
CREATE INDEX personnel_profiles_deleted_at_idx ON personnel_profiles(deleted_at);
CREATE TABLE person_relationships (
 id UUID PRIMARY KEY, person_id UUID NOT NULL REFERENCES persons(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 related_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 type VARCHAR(50) NOT NULL, relationship VARCHAR(120),
 created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ(6) NOT NULL, deleted_at TIMESTAMPTZ(6),
 CONSTRAINT person_relationships_person_id_related_person_id_type_key UNIQUE(person_id,related_person_id,type),
 CONSTRAINT person_relationships_not_self_check CHECK(person_id<>related_person_id),
 CONSTRAINT person_relationships_type_check CHECK(length(btrim(type))>0)
);
CREATE INDEX person_relationships_person_id_idx ON person_relationships(person_id);
CREATE INDEX person_relationships_related_person_id_idx ON person_relationships(related_person_id);
CREATE INDEX person_relationships_deleted_at_idx ON person_relationships(deleted_at);
ALTER TABLE sessions ALTER COLUMN user_id DROP NOT NULL,
 ADD COLUMN website_user_id UUID REFERENCES website_users(id) ON DELETE CASCADE ON UPDATE CASCADE,
 ADD CONSTRAINT sessions_exactly_one_owner CHECK ((user_id IS NOT NULL) <> (website_user_id IS NOT NULL));
ALTER TABLE refresh_tokens ALTER COLUMN user_id DROP NOT NULL,
 ADD COLUMN website_user_id UUID REFERENCES website_users(id) ON DELETE CASCADE ON UPDATE CASCADE,
 ADD CONSTRAINT refresh_tokens_exactly_one_owner CHECK ((user_id IS NOT NULL) <> (website_user_id IS NOT NULL));
ALTER TABLE otp_verifications ALTER COLUMN user_id DROP NOT NULL,
 ADD COLUMN website_user_id UUID REFERENCES website_users(id) ON DELETE CASCADE ON UPDATE CASCADE,
 ADD CONSTRAINT otp_verifications_exactly_one_owner CHECK ((user_id IS NOT NULL) <> (website_user_id IS NOT NULL));
ALTER TABLE auth_challenges ALTER COLUMN user_id DROP NOT NULL,
 ADD COLUMN website_user_id UUID REFERENCES website_users(id) ON DELETE CASCADE ON UPDATE CASCADE,
 ADD CONSTRAINT auth_challenges_exactly_one_owner CHECK ((user_id IS NOT NULL) <> (website_user_id IS NOT NULL));
CREATE INDEX sessions_website_user_id_idx ON sessions(website_user_id);
CREATE INDEX refresh_tokens_website_user_id_idx ON refresh_tokens(website_user_id);
CREATE INDEX otp_verifications_website_user_id_idx ON otp_verifications(website_user_id);
CREATE INDEX auth_challenges_website_user_id_idx ON auth_challenges(website_user_id);
COMMIT;
