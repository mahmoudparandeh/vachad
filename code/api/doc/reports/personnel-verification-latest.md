# Personnel Management verification

Verified on December 6, 2026, on the existing `main` branch in `code/api`. No branch, worktree, commit, reset, dependency installation or data reset was used.

The six ADMIN/permission-protected operations are POST and GET `/api/v1/personnel`, GET `/api/v1/personnel/all`, and GET/PATCH/DELETE `/api/v1/personnel/{id}`. The existing PersonnelProfile/service/module are extended; Person remains the identity authority. Both independent statuses use PersonnelStatus. Four nullable UUID references use RESTRICT foreign keys. Existing company/code uniqueness and nonunique personId are retained.

Migration `20261206010000_personnel_management` is applied in both isolated `vachad_test` and development `vachad`. Migration preservation tests compare old UUIDs, links, deleted state and microsecond timestamps, initialize both statuses to UNDER_REVIEW and references to NULL, and verify reference/person/company records are unchanged. Development deployment verified all registered migration checksums, included the already registered controlled identity contract only for history parity, and applied solely the new migration without rerunning the identity cutover.

| Check | Result |
| --- | --- |
| Prisma format, validate, generate | PASS |
| `npm run format:check` | PASS |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm test -- --runInBand` | 29 suites / 275 tests PASS |
| `npm run test:e2e` | 24 suites / 553 tests PASS |
| `npm run openapi:generate` | PASS; 100 unique operation IDs |
| `npm run test:runtime` | PASS; all 100 operations / 687 recorded real HTTP cases, plus four concurrent race requests |
| Development smoke | PASS; 17 actual requests, fresh build parity with committed OpenAPI |
| Self-review | PASS; no blocking issue found; no nested reviewer was invoked |

Runtime cases include every filter, combined filters, identity/code search, all six sort keys, 105-row all/page comparison, independent statuses, omitted/null handling, immutable identity, invalid/deleted/inactive references, effective company/code uniqueness, concurrent create/update conflicts, historical reference projection, soft deletion, reference in-use guards, ADMIN permission boundaries and website-token denial. The existing dependent service now requires APPROVED personnel status with an active company; organizationalStatus is independent. Focused existing identity/dependent regression tests exercise under-review/rejected rejection and approved eligibility.

Development before: Person 1, User 1, WebsiteUser 0, PersonnelProfile 0, PersonRelationship 0, Company 43, CompanyRepresentative 0, City 24, Unit 25, Position 3, Field 18, Role 3, Permission 35, RolePermission 47, Session 12 and RefreshToken 13. The dedicated seed adds exactly four permissions and four super-admin grants; old RBAC rows and timestamps are unchanged. Its second execution changes nothing. Existing data, account/password/session/refresh records, references, companies and file bytes match the baseline exactly. The only additional auth records are the verifier's own session and two refresh rows; that session and its refresh rows are revoked. No development personnel fixtures were invented.

The fixed cutoff remains exactly `2026-12-05T19:02:08.167Z`. Evidence with PostgreSQL JSON fingerprints is retained locally in `storage/personnel-development-verification.json`. Live smoke finished at `2026-12-06T04:12:43.992Z`. The verified server for this milestone is PID **29468**, `http://127.0.0.1:5555`, with Swagger at `/swagger`. PostgreSQL remains PID 27476 on port 55432. A later Companions milestone may supersede the API PID and operation inventory.

Created: personnel controller; four DTO/DTO-test files; service unit tests; additive migration; personnel deployment and narrow permission-seed helpers; fixture, TCP acceptance matrix, HTTP integration and migration-preservation tests; explicit development preservation/smoke script; Persian guide `doc/21-personnel.md`. Modified: Prisma schema; existing personnel service/module; RBAC vocabulary; reference in-use guard and tests; dependent eligibility and focused identity regression; OpenAPI generation output and inventory tests; runtime harness and docs index/API/schema/RBAC/testing cross-references. Detailed real HTTP matrix: `doc/reports/api-runtime-latest.md`.

Decisions: new HTTP creation accepts any nondeleted company, including inactive companies; the older internal identity-input path keeps its previous active-company rule. Normal reads exclude profiles whose Person/Company is deleted. Inactive historical references remain visible; deleted reference details become null without erasing stored IDs. Automatic destructive rollback is deliberately absent; corrections use forward migrations. Node's existing experimental VM-module and pg query-deprecation warnings remain nonblocking. No SMS vendor is contacted.

Personnel Companions is the separately authorized next milestone; this report records Personnel Management completion before that work begins.
