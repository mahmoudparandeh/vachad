# Development identity migration validation

Actual authorized cutover on December 5, 2026, current `main` branch, `code/api`. Final result: **PASS**, actual development migration and running compiled application verified. No reviewer agent was invoked.

## Target and immutable evidence

- Native PostgreSQL 18.1, loopback port 55432, database `vachad`, schema `public`; not Docker or the isolated database.
- Fresh read-only preflight: `2026-12-05T19:01:01.638Z`; no conflicts or invalid audited relationships.
- Old issuer reidentified as PID 35836, `node dist/main.js`, parent 18572, listener 5555; only that application was stopped.
- Fresh cutoff after issuer stop: **`2026-12-05T19:02:08.167Z`**. Persisted in ignored development `.env` and validated against development evidence. All previous configuration values preserved.
- Restricted private evidence/recovery directory: `C:\Users\mahmu\AppData\Local\Temp\opencode\identity-development-20261205-final`.
- Artifacts include `preflight.json`, `preflight-snapshot.json`, `frozen-baseline.json`, `cutoff.json`, `old-issuer.json`, `.env.before`, `vachad-before.dump`, `backup-toc.txt`, `backup-validation.sql`, `recovery-manifest.json`, `cutover-evidence.json`, `postcontract.json`, `live-verification.json`, `verification-row-ids.json`, process manifests, logs, and `final-audit.json`.
- The 64,849-byte custom-format archive's table of contents and all payloads were read successfully. This was archive validation, not an actual restore rehearsal. Both public/private storage directories existed with zero files. Recovery artifacts and raw SQL remain private.

## Controlled execution and preservation

```sh
npm run identity:deploy -- --target development --env .env
npm run identity:deploy -- --target development --env .env --execute --issuer-stopped --cutoff 2026-12-05T19:02:08.167Z --evidence <private-directory>/cutover-evidence.json
```

The second command actually executed and returned `phase=contract-verified`. No ordinary deploy staged contract prematurely. The runner took its baseline under controlled writes, applied ordinary expand/backfill, checked exact Person copies and every preserved fingerprint, and only then staged contract. Contract required the runner setting and checked its own identity-copy guard. The independent post-contract audit passed at `2026-12-05T19:02:27.678Z`.

Fingerprints use canonical PostgreSQL JSON and per-record SHA-256 without converting timestamps through JavaScript Date. The gate compared every legacy User column, all auth hashes/family/session/expiry/attempt/proof data, file/representative/role/grant rows, and company/reference data. Protected table column/index/constraint structures also matched. Final read-only verification after the live checks and restart again found every original row unchanged. Backfill changed only the new linkage and new Person records before gated removal of the four legacy columns.

| Table                   | Frozen baseline | After contract, before live checks | Final after live checks |
| ----------------------- | --------------: | ---------------------------------: | ----------------------: |
| users                   |               1 |                                  1 |                       1 |
| roles                   |               3 |                                  3 |                       3 |
| permissions             |              35 |                                 35 |                      35 |
| role_permissions        |              47 |                                 47 |                      47 |
| sessions                |              10 |                                 10 |                      11 |
| refresh_tokens          |              10 |                                 10 |                      12 |
| otp_verifications       |               0 |                                  0 |                       0 |
| auth_challenges         |               0 |                                  0 |                       0 |
| files                   |               0 |                                  0 |                       0 |
| cities                  |              24 |                                 24 |                      24 |
| units                   |              25 |                                 25 |                      25 |
| positions               |               3 |                                  3 |                       3 |
| fields                  |              18 |                                 18 |                      18 |
| companies               |              43 |                                 43 |                      43 |
| company_representatives |               0 |                                  0 |                       0 |

The extra session and two refresh rows belong only to this verification and are all revoked, retained for audit, and identified privately. All ten original session and refresh rows remain exact. No seed ran and no original auth record was used for rotation or logout.

## Actual migration journal and final schema

All nine migrations finished; none are failed or rolled back. All six original SQL files match their database journal checksums.

1. `20261204124241_init` — unchanged historical.
2. `20261204161840_user_identity_fields` — unchanged historical.
3. `20261204234500_phase2_identity_rbac_files` — unchanged historical.
4. `20261205170000_reference_data` — unchanged historical.
5. `20261205173000_rename_reference_field` — unchanged historical.
6. `20261205210000_add_companies` — unchanged historical.
7. `20261206000000_identity_expand` — ordinary, finished `2026-12-05T19:02:24.427751Z`.
8. `20261206001000_identity_backfill` — ordinary, finished `2026-12-05T19:02:24.448192Z`.
9. `20261206002000_identity_contract` — controlled directory only, staged after preservation gate; finished `2026-12-05T19:02:26.790780Z`.

Migration names are identifiers, including their December 6 prefixes; actual execution was December 5 UTC. Ordinary migration source still excludes contract.

The final identity layer consists of Person, WebsiteUser, PersonnelProfile, PersonRelationship, and PersonGender. Person is the sole identity/contact source. User retains nullable unique `personId`, ADMIN password/status/role/avatar, File ownership, and CompanyRepresentative relationships. The active application requires an active linked Person. The old `first_name`, `last_name`, `national_code`, and `phone` columns are absent from User only after gated contract.

Exactly **1 Person** exists for **1 pre-existing User**. Person identity plus `created_at`, `updated_at`, and `deleted_at` copied exactly; User UUID, password, status, role, avatar, and timestamps did not change. WebsiteUser, PersonnelProfile, and PersonRelationship each have **0 rows**. Four shared auth tables have nullable alternate owners with database XOR constraints. CompanyRepresentative retains its User FK. Company schema/data and all City/Unit/Position/Field columns/indexes/constraints/data are preserved. Full reference model blocks match the historical blocks after line-ending normalization. No personnel reference FK was added. All four new models are registered with soft delete.

Implementation registration: `PersonsModule/PersonService`, `WebsiteUsersModule/WebsiteUsersService`, `PersonnelModule/PersonnelService`, and `PersonRelationshipsModule/PersonRelationshipsService` are available through AppModule. Auth controller/service, WEBSITE controller, account context, token/challenge/OTP handling, JWT and permission/rate guards, Users mapping, Companies representative mapping, configuration validation, Prisma schema/client, and soft-delete extension supply the shared-identity behavior. Personnel and relationship work remains service foundations, with no extra public CRUD endpoints.

## Fresh build and real development HTTP

Reran successfully: `prisma validate`, `npm run prisma:generate`, `npm run typecheck`, `npm run openapi:generate` (includes the compiled build), `npm run format:check`, and `npm run lint`. No application source behavior was changed during cutover. Before report edits, a hash manifest confirmed every pre-existing tracked/untracked working file remained unchanged, including regenerated `openapi.json`. Existing uncommitted work was preserved.

The compiled app first ran as PID 9840, then was actually restarted from the same persistent configuration as **PID 24008**, `node dist/main.js`, working directory `code/api`. It remains listening on **`http://localhost:5555`**. The fixed cutoff stayed identical. Final audit at `2026-12-05T19:08:13.956Z` confirmed real database health, exact served-spec parity, auth guard rejection, and all-original-row preservation. Restart stderr was empty at inspection.

The 34 fresh development HTTP checks passed. Swagger UI and four assets are served; full `/swagger-json` equals regenerated `openapi.json` with 94 operations/unique IDs and 14 operations per auth prefix. Existing configured ADMIN login works, without password reset; signatures and typed claims, stored ownership/hash, serial refresh family/session preservation, predecessor revocation/replacement, and scoped logout all pass. ADMIN aliases share access. ADMIN at website `me` is 401; ADMIN credentials cannot log in as WEBSITE. All protected anonymous probes are 401. User/me identity is Person-mapped with no credential fields.

Company paginated/all/type-based responses match the exact stored seed IDs and values. Groups are **13/30/0/0**, with 13 roots and 30 children. References match exact stored rows: City 24, Unit 25, Position 3, Field 18. Permissions returns all 35 in an unpaginated array. Nonexistent website identify/OTP request returns generic data without account/proof creation or SMS-adapter contact. No development Person other than the required backfill, website account, personnel, or relationship was introduced.

Earlier isolated results remain distinct: **254 unit tests / 27 suites; 543 E2E tests / 22 suites; 508 compiled real HTTP cases / 94 operations**, all previously verified. These suites were not rerun against development. The prior isolated run migrated 1,693 legacy users and three disposable migration databases; its evidence was never reused for development.

## Compatibility and recovery limits

The fixed access ceiling is `2026-12-05T19:17:08.167Z`; the fixed legacy refresh ceiling is `2026-12-12T19:02:08.167Z`. The frozen database's latest original refresh expiry is earlier: `2026-12-12T13:11:08.988Z`. Eight original refresh rows were unrevoked/unexpired at the frozen baseline. No raw original token was available, so no live legacy token was fabricated, tested, rotated, or claimed valid. Individual original expiry, signature, owner/hash/session, revocation, and issuance-before-cutoff checks remain required. Legacy is ADMIN-only; isolated tests prove bounded acceptance and typed rotation.

There is no development WebsiteUser for positive login/website-to-admin smoke; those cases and independent passwords/personnel/dependent/proof invalidation remain isolated-test evidence. Real SMS delivery and external telemetry were not tested. The limiter is process-local. After contract, an old binary is incompatible; prefer forward repair. Emergency restore belongs in a separate recovery environment using the coordinated DB/config/storage artifacts, with explicit preservation/replay of post-cutover writes. No development reset, cleanup of real data, seed, branch/worktree operation, commit, dependency change, or reviewer agent was used.
