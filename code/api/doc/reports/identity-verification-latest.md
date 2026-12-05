# Identity refactor verification

Verified on December 5, 2026 in the existing `main` branch, from `code/api`. The final development audit completed at `2026-12-05T19:08:13.956Z`.

Result: implementation, isolated validation, actual controlled DEVELOPMENT migration, preservation gates, and the fresh compiled server PASS. The server remains running on port 5555 as PID 24008. No reviewer or other subagent was spawned during the cutover, as requested.

## Earlier implementation and isolated checks

The results below were verified before the development cutover. The 254 unit tests, 543 E2E tests, and 508 compiled real HTTP cases were not rerun against development and must not be presented as development tests.

| Check                                       | Confirmed result                                 |
| ------------------------------------------- | ------------------------------------------------ |
| `npm run format:check`                      | PASS                                             |
| `npm run lint`                              | PASS, zero warnings                              |
| `npm run typecheck`                         | PASS                                             |
| `npx prisma validate`                       | PASS                                             |
| `npm run prisma:generate`                   | PASS, generated client 7.10.1                    |
| `npm run build`                             | PASS, also rebuilt by final runtime verification |
| `npm test -- --runInBand --silent`          | 27 suites, 254 tests PASS                        |
| `npm run test:e2e -- --silent`              | 22 suites, 543 tests PASS, no skipped tests      |
| `npm run openapi:generate`                  | PASS, committed-spec working copy regenerated    |
| `npm run test:runtime`                      | 94 operations, 508 real TCP HTTP cases PASS      |
| Final isolated read-only identity preflight | PASS                                             |
| `git diff --check`                          | PASS                                             |

The live HTTP inventory has 14 operations for each of `/api/v1/auth`, `/api/v1/admin/auth`, and `/api/v1/website/auth`, with 94 unique operation IDs overall. Every advertised operation has successful and error HTTP coverage; protected routes also have an authentication boundary. The runtime harness loads the compiled application and uses an ephemeral loopback listener with the dedicated test database/storage. Only the outbound SMS adapter is substituted. No paid vendor is contacted. The full matrix is in [api-runtime-latest.md](api-runtime-latest.md).

## Isolated migration evidence

The controlled command was actually executed against `vachad_test`:

```sh
npm run identity:deploy -- --target isolated --env .env.test --execute --evidence storage/test/identity-cutover.json
```

The preservation gate passed for all 1,693 pre-existing users, 1,237 sessions, 507 refresh tokens, 525 OTP records, 395 challenges, 315 files, 575 roles, 952 permissions, 637 grants, 2,206 cities, 2,200 units, 2,179 positions, 2,194 fields, 1,299 companies, and 67 company representative links at the original cutover. These are pre-existing isolated-test counts, not development counts or the later counts after new fixtures. The evidence stores IDs and canonical SQL row hashes; no plaintext credentials or identity values are included. Later test/runtime runs retain the fixed isolated cutoff while taking a current baseline for their already-contracted database.

The first actual attempt caught a syntax error in the new backfill checksum condition. Expand completed; backfill and contract did not. A read-only inspection confirmed zero Person rows and zero links. Only that failed test backfill was marked rolled back before the SQL was corrected and the controlled deployment resumed. No historical migration was edited.

Three migration tests create uniquely named disposable databases from the original six migrations and remove only those resources. They prove populated legacy/auth/file/company-representative preservation, microsecond timestamp and deletedAt copies, gated contract, failure with legacy columns retained, resume with the original baseline/cutoff, and refusal of invalid legacy identity. Unit tests prove all six historical SQL checksums and all four complete reference-model blocks remain unchanged, reject normalized duplicates/missing/noncanonical identifiers, and check target/cutoff safety. The shared test database was never reset, dropped or truncated.

## Security and identity regressions

Tests cover Person reuse, mismatch/deleted reservation, concurrent reuse, no implicit accounts, independent account provisioning/passwords, explicit context guards, one-owner database checks on all four auth tables, OTP/challenge replay, cross-context challenges and tokens, refresh rotation/reuse, logout scope, nullable-phone generic outcomes, bounded legacy ADMIN issuance and typed rotation, rejection of untyped website access, multiple-company personnel, code uniqueness, dependent direction/eligibility/self/duplicate rules, and all four new soft-delete delegates.

Self-review fixes include rejecting non-string JWT identifiers before regex/database work, returning a supported result type from the advisory lock query, refusing active admin/restore through a deleted Person, rechecking the current national code under the account lock, locking reused Persons, and consuming pending proofs for both accounts when shared phone/national code changes. That last regression was demonstrated as a failing real HTTP test before the fix; passwords/statuses of the other account remain untouched.

## Actual development cutover

The fresh read-only preflight at `2026-12-05T19:01:01.638Z` found the original schema with six successful historical migrations, 1 active User, 10 sessions, 10 refresh tokens, 43 companies, and 70 reference rows. Canonical identity assessment returned no missing, invalid, noncanonical, or duplicate identities; every audited auth/file/role/representative relationship was valid. The reference counts are **City 24, Unit 25, Position 3, Field 18**.

PID 35836 was reidentified by listener, executable, command, and parent before stopping only that application. The fixed DEVELOPMENT cutoff was captured after it stopped: **`2026-12-05T19:02:08.167Z`**. A restricted private directory contains the frozen SQL fingerprints, original process command, configuration backup, 64,849-byte custom-format database backup, upload-directory copies/manifests, and development-only evidence. The archive table of contents and all archive payloads were read successfully; no restore rehearsal was performed. There were no upload bytes to copy. No isolated cutoff or evidence was reused.

The actual runner command used `--target development --env .env --execute --issuer-stopped --cutoff` with that fixed value and a new private evidence path. Ordinary expand/backfill completed, the external preservation and exact Person-copy gates passed, and only then the runner staged and applied contract. Its result was `phase=contract-verified`. The separate post-contract audit at `2026-12-05T19:02:27.678Z` matched every original row and all protected structures to the frozen baseline. All nine journal entries finished successfully, with no failed or rolled-back entries.

The final schema has Person, WebsiteUser, PersonnelProfile, PersonRelationship, and PersonGender; User has nullable unique `personId` and no legacy first-name/last-name/national-code/phone columns. The single pre-existing User links to one new Person. User UUID, password, status, role, avatar, ownership, and all original timestamps remain exact; Person identity and all three timestamps were copied exactly, without JavaScript timestamp conversion. WebsiteUser, PersonnelProfile, and PersonRelationship counts remain zero. Four auth-table owner-XOR checks are present. CompanyRepresentative still references User; there is no personnel FK to City/Unit/Position/Field. All four new models are registered in the soft-delete extension, and all four full reference model blocks remain byte-equivalent to their historical versions after line-ending normalization.

| Fresh cutover check                                          | Actual result                                                                                  |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Development runner read-only preflight and independent audit | PASS; zero unmigratable users/conflicts or broken links                                        |
| Expand / backfill / external gate / controlled contract      | PASS; actual development `contract-verified`                                                   |
| Independent post-contract preservation audit                 | PASS; all 15 original tables, protected structures, and Person timestamps                      |
| Prisma validation / client generation                        | PASS; client 7.10.1                                                                            |
| Typecheck / compiled build / OpenAPI regeneration            | PASS                                                                                           |
| Format check / lint                                          | PASS; zero lint warnings                                                                       |
| Live development HTTP checks                                 | 34 PASS; real listener on 5555                                                                 |
| Actual restart with persisted cutoff                         | PASS; additional health, full Swagger parity, and unauthenticated guard checks                 |
| Final original-row and working-file audit                    | PASS; all original rows exact and all pre-existing working files unchanged before report edits |

## Fresh live verification

Swagger UI, its four required assets, and `/swagger-json` return 200. The complete served OpenAPI document equals the regenerated `openapi.json`: 94 operations, 94 unique operation IDs, and 14 operations for each auth prefix. The health response confirms the real development database is up.

The existing configured ADMIN credentials were used privately, without changing the password or identity. Login through `/api/v1/admin/auth`, both ADMIN `me` aliases, and users listing work with Person-mapped identity. The access and refresh signatures and `sub/accountType/personId/sid/type` claims were verified; refresh also has its own `jti`. Stored ownership, token hash equality, same-session/same-family serial rotation, predecessor revocation/replacement, scoped logout, and rejection after logout all passed. No raw token or credential was logged or retained in evidence.

Companies paginated, all, and type-based responses match the exact existing stored IDs and values. Groups are `13/30/0/0`; there are 13 TYPE_1 roots and 30 TYPE_2 children. All reference get-all results match the exact stored rows: City 24, Unit 25, Position 3, Field 18. Permissions returns an unpaginated array of 35. Anonymous protected routes and an ADMIN token at website `me` return 401. Website identify/OTP request for a verified nonexistent identity return the generic response without creating any account/proof or contacting an SMS adapter; the ADMIN credential cannot log in as WEBSITE.

Only one verification session and two refresh-token rows were created; all are revoked and retained for audit. Final totals are **11 sessions and 12 refresh tokens**, including the **10 original sessions and 10 original refresh rows preserved exactly**. No original session was revoked, rotated, deleted, or otherwise changed by the smoke checks. The final audit after the real application restart again verified preservation, all owner constraints, reference model blocks, and unchanged original configuration values.

The development `.env` now stores `AUTH_LEGACY_CUTOFF=2026-12-05T19:02:08.167Z`; every pre-existing configuration value, including signing keys, was preserved. The compiled validator accepted it, and it remained identical across an actual new-server restart (PID 9840 to PID 24008). Final listener: **`http://localhost:5555`**, Swagger: **`http://localhost:5555/swagger`**. The restarted process had an empty stderr log at verification.

## Legacy bounds and practical limits

No pre-existing raw legacy token was supplied or retained, so live legacy-token acceptance/rotation was **not** claimed or simulated. Bounded legacy ADMIN behavior and typed rotation remain covered by the earlier isolated tests. The frozen database contains 8 unrevoked, unexpired original refresh rows. Their latest stored original expiry is **`2026-12-12T13:11:08.988Z`**; all original stored issuance times are before cutoff. The absolute configured legacy refresh ceiling is cutoff plus 7 days, **`2026-12-12T19:02:08.167Z`**, and the access ceiling is cutoff plus 15 minutes, **`2026-12-05T19:17:08.167Z`**. Individual original token expiry, valid signatures, real session/owner/hash, and revocation checks still apply, so these ceilings do not extend any token. No original raw access-token expiry was available to measure. Compatibility is ADMIN-only and the cutoff does not roll on restart.

No WebsiteUser exists in development; website-positive and website-to-admin negative behavior, independent passwords, personnel/dependent rules, and data-mutation proof invalidation are supported by the earlier isolated suites, not by newly invented development accounts. No website/personnel/dependent record was created, no real SMS delivery was tested, and no seed was run. There was no reset, migration reset, history rewrite, branch/worktree change, commit, dependency change, or forced gate bypass.

After contract, do not run the old binary against this database. Prefer forward repair; emergency recovery requires the coordinated private DB/config/upload backup in a separate recovery environment and a decision about preserving/replaying later writes. Reading the archive successfully is not a completed restore rehearsal. The limiter is process-local and real SMS/telemetry remain operational limits.

Detailed results: [migration validation](identity-migration-validation-latest.md), [conflict assessment](identity-conflicts-latest.md), and the updated [Persian cutover and rollback runbook](../20-identity-migration.md). Private operational evidence is under `C:\Users\mahmu\AppData\Local\Temp\opencode\identity-development-20261205-final`; it includes sensitive recovery artifacts and must stay outside public documentation/storage.

Non-blocking runtime notices: Node's experimental VM-modules warning and the existing pg concurrent-query deprecation warning. The suites exit successfully. The deliberate health-disconnection and exception-filter tests emit expected 503/500 events; these are asserted test scenarios. The limiter is still process-local and external telemetry/SMS delivery remain operational concerns described in the existing security documentation.
