# Unified Person APIs — third-phase implementation and verification

Date: December 6, 2026. Work is in the original `main` working tree under `code/api`; no branch, worktree, commit, reset, dependency installation or migration was created. The earlier personnel and companion work remains uncommitted and preserved. This report describes only the third phase.

## Implemented contract

- Added protected ADMIN `POST /api/v1/persons/lookup` with the existing response envelope and exactly eight safe identity fields. Deleted and missing persons return `{exists:false,person:null}`. Lookup does not create or change records.
- Existing POST `/personnel`, `/users` and `/personnel-companions` accept validated `{person,personnel}`, `{person,user}` and `{person,companion}` JSON bodies. Their PATCH operations accept independent optional identity/business objects and resolve only the currently associated Person.
- The existing PersonService now has an explicit authoritative `resolveIn` path. It validates the submitted identity, locks the national-code key with the existing advisory-lock namespace, reuses an active Person without writing it, or creates Person inside the same final business transaction. The unrelated strict `findOrCreateIn` matching behavior remains intact. Deleted identifiers stay reserved. Constraint failures are translated after transaction rollback; no query is attempted inside an aborted transaction.
- Person-only PATCH preserves the business row including its timestamp; business-only PATCH preserves the entire Person row. Shared identity reads reflect directly through relations. Sensitive identity changes retain pending OTP/challenge invalidation in both account contexts under the existing Person-first auth lock order, without changing passwords/settings or broadly revoking sessions.
- Added `persons.read/create/update`, with default grants only to super-admin. Business permissions remain required. All HTTP creates require identity-read permission, new identities additionally require identity-create permission, and any identity object in PATCH requires identity-update permission. Business-only updates need no identity-update grant. Existing role-assignment checks, separate status permission/revocation, multipart upload compensation and image ownership checks remain enforced.
- User responses add full nested Person while retaining the previous derived flat aliases and masked flat identifiers. Personnel and companion responses return the full safe Person identity and date-only birthDate. No Person avatar or password CRUD was added. Website account contracts, CompanyRepresentative, PersonRelationship and reference hierarchies were not changed in this phase.

## Compatibility and deliberate restrictions

Validated legacy flat personnel/companion `personId` creates and existing flat/multipart user creates remain available. Matching optional `personId` plus nested nationalCode is accepted; mismatches are rejected. Old business-only flat PATCH remains supported. Legacy flat user identity PATCH now also requires `persons.update`. Unknown or mixed flat/nested business fields are rejected through the same strict ValidationPipe, including recursive DTO validation.

Companion PATCH `personId` reassignment is deliberately rejected with 400, superseding the second phase. Password and arbitrary Person rebinding remain forbidden. Default admins do not silently gain the new identity powers; existing `users.create` alone is insufficient for identity creation/reuse. Full details and the permission table are in [the Persian unified-contract guide](../23-unified-person-apis.md).

## Files created or changed in this phase

- Person module: `src/modules/persons/person.service.ts`, `persons.module.ts`, new `persons.controller.ts`, new `dto/person-input.dto.ts`, `dto/person-response.dto.ts`, `validated-person-body.pipe.ts` and their new unit tests.
- Business modules: personnel and companion controllers/services/write DTOs/identity response DTOs; users controller/service, new `dto/unified-user.dto.ts`, existing create/update/response DTOs.
- Permissions/documentation: `src/common/constants/rbac.constants.ts`, three added Persian validation messages in `messages.fa.ts`, narrowly extended `src/scripts/personnel-permissions.seed.ts`, scoped OpenAPI schema generation in `src/bootstrap.ts`, and regenerated `openapi.json`.
- Tests: four `test/unified-*.e2e-spec.ts` suites, `test/fixtures/person.factory.ts`, `test/fixtures/unified-person-runtime.ts`, `test/unified-person-development.ts`; existing runtime fixtures and OpenAPI/company count assertions updated only for the requested new projection, operation and rebind restriction.
- Documentation: `doc/23-unified-person-apis.md`, links/notes in README/API/RBAC/testing docs, this report and a completion pointer in the original handoff. The generated HTTP matrix is `doc/reports/api-runtime-latest.md`.

## Confirmed checks

- `npx prisma validate`: PASS; no schema change or client regeneration was necessary in this phase.
- `npm run openapi:generate`: PASS, including fresh production build. The generated inventory independently contains 107 operations and 107 unique operation IDs; lookup requires `persons.read`. Nested/legacy alternatives are strict, nullable fields retain their real types, and companion PATCH has no personId property.
- Development baseline: `storage/unified-person-development-verification.json` captured exact PostgreSQL JSON row fingerprints for 21 tables, migration journal and development file bytes before any feature seed. The fixed cutoff was verified as `2026-12-05T19:02:08.167Z`.
- Independent read-only development migration audit: all 11 registered migration checksums match their actual ordinary/controlled source files; zero migrations applied or rewritten.
- Current source-tree inspection confirms `code` contains only `api`; no frontend or UI was invented.

## Final executed results

| Command or check | Actual result |
| --- | --- |
| `npm run format:check` | PASS; all matched files use Prettier formatting |
| `npm run lint` | PASS; zero errors or warnings |
| `npm run typecheck` | PASS; zero TypeScript errors |
| `npm test -- --runInBand` | PASS; **311 tests / 33 suites** |
| `npm run test:e2e` | PASS; **562 tests / 29 suites**, no skipped tests reported |
| `npx prisma validate` | PASS |
| `npm run openapi:generate` | PASS, including production build and generated spec |
| `npm run test:runtime` | PASS, including a new production build; **107 operations / 976 real HTTP requests** |
| Development baseline | PASS; 21 exact row/table fingerprints, migration journal, file-byte fingerprints and cutoff |
| `npm exec -- tsx test/unified-person-development.ts seed` | PASS; exactly **3 new permissions + 3 super-admin grants**, second-run idempotence verified; no existing account/reference/company/role changes |
| `npm exec -- tsx test/unified-person-development.ts smoke` | PASS; **23 actual requests**, 107 unique live Swagger operations, deep parity with generated `openapi.json`, readonly lookup and preservation checks |

The earlier complete runtime matrix had 831 requests over 106 operations. This phase extends it to 976 requests over 107 operations; counts are generated by the actual HTTP harness, not extrapolated. Existing reference, company, auth/OTP, refresh, RBAC, file, personnel and companion operations remain covered. The acceptance matrix additionally verifies authoritative reuse with conflicting valid submitted values, unchanged persisted timestamps, phone/account/deleted reservations, concurrent national-code reuse and company-code rollback, both/person-only/business-only PATCH, null/unknown/mixed/rebind rejection, explicit identity permissions, shared reflection, and pending proof invalidation in both account contexts through all three update APIs.

Only the identified old app process **10520** was replaced. The fresh compiled app is **PID 17232**, listening at `http://127.0.0.1:5555`; Swagger is `/swagger/` and `/swagger-json`. Native PostgreSQL PID **23968** on 55432 was not stopped or restarted. The development smoke verified ADMIN authentication and refresh, wrong-context rejection, existing user/personnel/companion read paths where records exist, company/reference/permission reads, lookup found/not-found/invalid/auth cases, and live health/spec parity. It created no development identity, personnel, companion, company, reference or file fixtures. Only its own additional session and rotated refresh rows were revoked; every original auth row remains fingerprint-identical.

The final preservation evidence is `storage/unified-person-development-verification.json`; the full generated operation/case matrix is [api-runtime-latest.md](api-runtime-latest.md). Development migrations remain exactly 11, with all original checksums matching source. **No migration was needed, created, applied or rewritten.** The fixed auth cutoff remains exactly `2026-12-05T19:02:08.167Z`.

## Focused self-review

No nested reviewer was spawned, per the task instruction. The focused review inspected actual schema/guards, transaction boundaries, reference/parent/Person lock order, sensitive proof invalidation, strict DTO alternatives, identity projections, role and avatar checks, and the fail-closed development verifier. It caught and corrected nested status updates initially allowing an unchanged status; a failing HTTP test was added first and the existing 400 rule is now retained. **Focused self-review: PASS; no unresolved blocking code issues.**

Non-blocking observations: the existing PostgreSQL adapter emits the `client.query()` concurrent-query deprecation warning under test execution; all suites pass without retrying failures. The full E2E suite deliberately logs its test-only 500 error-filter and 503 dependency-health cases; the compiled business HTTP matrix has no unexpected server-error result. These existing test/dependency concerns were not used to justify unrelated changes.

External paid SMS delivery is deliberately excluded; isolated tests use the existing outbound test adapter. No external notification, commit, push or PR was made.
