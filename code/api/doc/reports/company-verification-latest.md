# Company implementation and development verification

Verified on December 5, 2026. Result: **PASS**. The existing implementation was completed on the current branch. No branch, worktree, commit, dependency installation, reset, drop, or truncate was used.

## Implementation and focused review

The seven Company operations, DTOs, transactional service, shared hierarchy lock, representative pivot, exact 43-company seed, RBAC integration, migration, Persian Swagger documentation, and runtime coverage are present. Relevant files are:

- `src/modules/companies/`: controller, module, service, transaction lock, DTOs, and unit tests.
- `src/scripts/company-data.seed.ts` and `src/scripts/seed.ts`: exact supplied names and parent mapping, insertion-only company seed, standard seed integration.
- `prisma/schema.prisma` and `prisma/migrations/20261205210000_add_companies/`: models, additive migration, and guarded manual rollback.
- `src/app.module.ts`, `src/bootstrap.ts`, `src/common/constants/{rbac.constants,messages.fa}.ts`, and `src/prisma/soft-delete.extension.ts`: application, documentation, authorization, messages, and universal soft deletion.
- `test/companies.e2e-spec.ts`, `test/company-seed.e2e-spec.ts`, `test/seed.e2e-spec.ts`, `test/runtime-api.ts`, and `test/fixtures/company*`: HTTP, persistence, seed preservation, concurrency, and compiled runtime coverage.
- `openapi.json`, `README.md`, `doc/{04-database,11-roles-permissions,14-database-models,15-api-reference,19-companies}.md`, `doc/README.md`, and the runtime report: contract and documentation.

Focused self-review found that both Company models were missing from the central soft-delete registry. Two new integration tests first failed because normal-client deletion physically removed their rows. Adding `Company` and `CompanyRepresentative` to the registry makes those tests pass and preserves their rows with `deletedAt`. No independent reviewer agent was spawned, as instructed. No blocking issues remain from this review.

## Final verification commands

Commands ran from `code/api`, using the repository's existing npm/Jest/Supertest setup. All final commands exited successfully.

| Command | Result |
| --- | --- |
| `npm run format:check` | PASS |
| `npm run lint` | PASS; zero warnings |
| `npm run typecheck` | PASS |
| `npx prisma validate` | PASS |
| `npm run prisma:generate` | PASS |
| `npm test -- --runInBand` | 24 suites; 232 tests passed |
| `npm run test:e2e` | 20 suites; 522 tests passed |
| `npm run openapi:generate` | Build and generated OpenAPI passed |
| `npm run test:runtime` | Fresh build; 66 operations; 434 real HTTP cases passed |
| `git diff --check` | PASS |

The final E2E and runtime writes used only the guarded `localhost:55432/vachad_test` database and `storage/test` roots. The deliberate health/exception failure scenarios emit expected error logs while their assertions pass. The runtime matrix is [api-runtime-latest.md](api-runtime-latest.md).

## Development migration, seed, and preservation

Read-only inspection confirmed `localhost:55432/vachad`, schema `public`, user `postgres`, SSL disabled, five existing applied migrations, and no Company tables before deployment. `npm run prisma:migrate:deploy` then successfully applied only `20261205210000_add_companies`; the five historical migration files were not changed.

The standard development command `npm run prisma:seed` ran twice:

| Run | Raw | Inserted | Existing | Reserved deleted | Skipped |
| --- | --- | --- | --- | --- | --- |
| First | 43 | 43 | 0 | 0 | 0 |
| Second | 43 | 0 | 43 | 0 | 0 |

Full database row snapshots, including timestamp text at database precision, prove that every Company row and representative pivot is exactly unchanged between the first seed, second seed, and final HTTP verification. All 43 company IDs are UUID v4, all companies are active and nondeleted, and all phones are valid 11-digit `09` values. Exact names and parent UUID mappings match the supplied seed list. There are 13 TYPE_1 roots, 30 TYPE_2 children, no TYPE_3/TYPE_4 rows, and zero representative pivots.

The historical `company-preservation-before.json` was usable: all 148 original row hashes matched before deployment when computed using its original pg-row JSON serialization. The development migration changed none of those rows. After both standard seed runs and final authenticated HTTP checks:

- The existing user row, including credentials and state, is exactly unchanged.
- All 70 reference rows are exactly unchanged: 24 cities, 18 fields, 25 units, and 3 positions.
- The existing file table and configured development storage are unchanged; both were empty in the baseline.
- Permissions increased from 31 to 35 and role-permission rows from 43 to 47. The four additions are exactly `companies.create`, `companies.read`, `companies.update`, and `companies.delete`, with grants only to `super-admin`.
- Existing role, permission, and grant values are unchanged except `updated_at`, which the pre-existing standard RBAC seed refreshes on upsert. There are no other changes to those existing rows.

Snapshots and the redacted HTTP result are retained locally under `C:\Users\mahmu\AppData\Local\Temp\opencode\company-finish-*`. Snapshot contents are not published in this report.

## Fresh development process and real HTTP checks

The old application listener was identified by its listening port and Node command before it was stopped. The final fresh `node dist/main.js` process is **PID 35836**, listening at **http://localhost:5555**. It was left running after verification. Swagger is available at **http://localhost:5555/swagger**.

Eighteen development HTTP requests passed, including normal password login, identity/permission reads, paginated companies, `/companies/all`, `/companies/type-based`, company detail, all four existing reference `/all` routes, permissions, health, Swagger HTML/assets, and `/swagger-json`. The verification session was logged out afterward. No Company API mutation was performed against development.

The live OpenAPI document exactly matches generated `openapi.json` and contains all 66 operations, including all seven Company operations. The default Company page contains 20 of 43 rows; `/companies/all` returns all 43; `/companies/type-based` returns exactly four keys with counts **13 / 30 / 0 / 0**. Parent projections are nonrecursive, and representatives are empty. The existing reference reads return **24 / 18 / 25 / 3**, and the permissions read returns **35**.

External paid SMS delivery was not exercised; isolated tests use the established test adapter. No UI review was applicable to this backend work. No remaining implementation follow-up was identified.
