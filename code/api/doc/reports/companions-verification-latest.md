# Personnel Companions verification

Verified on December 6, 2026 in the existing `main` working directory, after completing and verifying Personnel Management. Both milestones are implemented and deployed. The separately authorized unified Person-based API task is **pending**, with a concrete continuation guide in `unified-person-handoff.md`; no lookup/unified contract or persons permissions are claimed here.

## Delivered contract

Six ADMIN/permission-protected operations: POST and GET `/api/v1/personnel-companions`, GET `/api/v1/personnel-companions/all`, and GET/PATCH/DELETE `/api/v1/personnel-companions/{id}`. `/all` requires a valid parentId and returns all matching rows without pagination or a silent cap. The parent is PersonnelProfile, not Person, and requires only nondeleted existence; approval statuses are not conditions.

PersonnelCompanion contains only UUID identity/reference keys, CompanionRelationship, and universal timestamps. It has no copied identity fields. Person is the identity source; both existing account types remain independent. Reuse of a Person, including the same parent/person/relationship pair and self-companion selection, is allowed. The present flat PATCH permits validated Person reassignment, as explicitly requested by this milestone; the later unified API task intentionally replaces that behavior with associated-Person editing and prohibits arbitrary reassignment.

Person projection includes id, firstName, lastName, nationalCode, phone, fatherName, gender and date-only birthDate; parent projection is id/personnelCode/companyId; city is null or id/name. No auth fields or deletedAt are exposed. Explicit ADMIN permissions protect unmasked identity fields. Companion/related-Person/parent deletion hides the companion from normal reads; soft parent deletion does not cascade. Historical inactive cities remain linked; historical deleted city details become null without erasing cityId. City soft deletion is prevented while any nondeleted personnel or companion uses it.

## Migration and preservation

`20261206020000_personnel_companions` is actually applied and registered in both isolated `vachad_test` and development `vachad`, after `20261206010000_personnel_management`. It adds one enum, one table, three RESTRICT foreign keys and four indexes. It does not alter or recreate old tables or introduce person/pair uniqueness. PersonRelationship was not changed by the Companions task. Its preexisting dependent eligibility adjustment belongs only to the earlier Personnel milestone.

The service restart stopped the former API and dedicated PostgreSQL process. The existing native PostgreSQL 18.1 data directory was located and recovered with its original port option; no database was reset, recreated or restored over current data. Both journals were inspected before continuation. The previously applied personnel and controlled identity migrations were retained; development deployment verified checksum/history parity and applied only the pending companion migration. The identity cutover/backfill/contract was not rerun.

Development baseline before companions: Person 1, User 1, WebsiteUser 0, PersonnelProfile 0, PersonnelCompanion 0, PersonRelationship 0, Company 43, CompanyRepresentative 0, City 24, Unit 25, Position 3, Field 18, Role 3, Permission 39, RolePermission 51, Session 13 and RefreshToken 15. The only RBAC additions are four `personnel-companions.*` permissions and four super-admin grants: totals Permission 43 and RolePermission 55. Repeating the dedicated seed changes nothing. Every earlier RBAC row/timestamp, identity, account/password, original auth row, personnel, relationship, company/reference row and file byte matches the baseline. No development business fixtures were invented. Only the verifier's own additional session and two refresh rows were added and revoked.

`AUTH_LEGACY_CUTOFF` remains exactly `2026-12-05T19:02:08.167Z`. Fingerprint evidence is retained in `storage/companions-development-verification.json`; Personnel milestone evidence remains in its separate file. Existing microsecond timestamps are compared through PostgreSQL JSON rather than JavaScript Date truncation. The transactional migration regression preserves earlier profile rows, verifies independent personnel defaults and NULL references, and checks companion FK/uniqueness properties without resetting shared databases.

## Verification results

| Command / check | Confirmed result |
| --- | --- |
| `npm exec prisma format` | PASS |
| `npm exec prisma validate` | PASS |
| `npm run prisma:generate` | PASS |
| `npm run format:check` | PASS |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm test -- --runInBand` | 31 suites / 292 tests PASS |
| `npm run test:e2e` | 25 suites / 556 tests PASS |
| `npm run openapi:generate` | PASS; 106 unique operation IDs |
| `npm run test:runtime` | All 106 operations / 831 recorded real HTTP requests PASS |
| Explicit development deploy and narrow seed | PASS; migration applied once, seed idempotence and preservation PASS |
| `npm exec -- tsx test/personnel-development.ts smoke --companions` | 21 actual live requests PASS; complete Swagger parity and preservation PASS |
| Self-review | PASS; no blocking issue found; no nested reviewer invoked |

The shared TCP matrix covers required/all filtering, every filter type, combined personal filters, personal-only search, all six sort keys, 105-row uncapped all/page behavior, null scalar/date projection, enum/UUID/null validation, identity-field rejection, unknown/deleted parent/Person, inactive/deleted/missing city, repeated Person/pair reuse, all editable relationships, omitted/null PATCH behavior, missing/deleted targets, soft deletion without identity/account damage, website-context denial, city in-use protection and simultaneous parent/companion city assignments with compatible lock order. The full runtime inventory also sends unauthenticated and insufficient-permission requests for protected operations. Existing Personnel/auth/company/reference/security suites remain green.

The outbound SMS adapter alone is isolated; no SMS vendor is contacted. Node VM-module and pg query-deprecation warnings are existing nonblocking warnings. Deliberate health/error tests emit expected 503/500 logs while their assertions pass. PowerShell output may display Persian as question marks; source/OpenAPI files contain proper Unicode and no replacement characters in the checked Personnel guide/DTO/spec.

## Current server and next work

Fresh compiled API PID **10520** is running at `http://127.0.0.1:5555`; Swagger is `/swagger`, JSON is `/swagger-json`. Native PostgreSQL PID **23968** remains on localhost port 55432. Final live smoke finished at **2026-12-06T16:32:10.587Z** and checked 106 live operations with unique IDs, health/database connectivity, authenticated identity, permissions, personnel page/all/missing-ID, companion empty page, mandatory-parent validation, unknown-parent 404, missing companion 404, existing companies/references, refresh rotation and own-session revocation. The development database has no personnel/companions, and no records were invented to change that.

Created source: `src/modules/personnel-companions/{personnel-companions.controller,personnel-companions.service,personnel-companions.module}.ts`, DTO files and unit tests; companion migration; `test/companions.e2e-spec.ts`, `test/fixtures/companion.factory.ts`, `test/fixtures/companion-runtime.ts`; Persian `doc/22-personnel-companions.md`; this report and unified-task handoff. Updated: Prisma schema/reverse relations, AppModule, soft-delete model registry, RBAC vocabulary, city in-use guard/mock, safe additive deployment and narrow seed helpers, explicit feature-specific development verifier, shared migration/OpenAPI/count tests, runtime matrix integration, generated OpenAPI and API/schema/RBAC/testing/index links. Earlier Personnel deliverables remain as reported in `personnel-verification-latest.md`.

No branch, worktree, commit, reset, history rewrite, new dependency, destructive migration or unrelated service termination was performed. The third task is intentionally left for a fresh backend session before this session's turn limit: add protected Person lookup and explicit persons permissions, validated nested authoritative-reuse creates and associated-Person updates across users/personnel/companions, preserve compatible validated legacy shapes, enforce conditional identity permissions and atomic rollback, retain proof invalidation and all account security rules, and verify the resulting expected 107 operations. See `unified-person-handoff.md` for exact source locations, lock-order warnings, preservation instructions and test requirements.
