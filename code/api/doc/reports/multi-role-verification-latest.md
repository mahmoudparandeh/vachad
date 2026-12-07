# Multi-role ADMIN verification

Verified on **December 7, 2026**. The feature is running in **local development** at `http://127.0.0.1:5555`; this report makes no staging or production deployment claim.

## Final state

- Fresh compiled process: `node dist/main.js`, **PID 1176**, started December 7, 2026 at `09:11:27 +03:30`.
- The previous 107-operation issuer, PID 26904, was identified by its listener and command line and stopped before migration. PostgreSQL PID 23968 on port 55432 was left running.
- Live health is HTTP 200 with database `up`. Swagger HTML, CSS, bundle and initialization script are HTTP 200.
- The live generated OpenAPI document exactly matches `openapi.json`: **113 operations**, **113 unique operation IDs**, **15 distinct Persian operation tags**. All original 107 method/path operations remain; six were added.
- The three controlled role migrations have completed in both the isolated migration fixture and the development database. Development has **14 successful migration records**, formerly 11, with no unfinished migration.
- All original development row fingerprints, original migration records/checksums, original role assignments, and public/private storage bytes passed preservation checks after migration and live authentication.

## Implemented contract reviewed

`UserRole` is an explicit UUID/timestamps/soft-delete join with unique `(userId, roleId)`, a cascading User FK and restrictive Role FK. `Session.activeRoleId` is nullable with a restrictive Role FK. Website sessions must retain a null role. The role model uses its existing soft-delete state; no invented role business status was added. This feature does not change the Person model.

ADMIN password login, OTP login and first-password completion return a mandatory restricted role-selection response, including when only one usable role exists. The random, short-lived, purpose-bound selection proof is stored hashed and consumed once under transaction/account locks. No normal access/refresh pair or primary-login session is created before selection. Completion is blocked when no usable assigned role remains. Forgot-password remains a non-login flow.

The new operations are exposed at both `/api/v1/auth` and `/api/v1/admin/auth`:

| Method | Suffix | Result |
| --- | --- | --- |
| POST | `/select-role` | Consume restricted proof, revalidate current assignment, complete login/recovery |
| GET | `/available-roles` | Current account's usable assigned role summaries |
| POST | `/switch-role` | Change only the current Session and rotate tokens |

Normal ADMIN requests verify the active account/Person, Session ownership and revocation, token role/context equality and the current non-deleted assignment/Role. Permissions are resolved from only the selected role. An unselected role, including super-admin, contributes no authority. `roleContext` is the Session `updatedAt` millisecond value; explicit changes advance it monotonically, preventing old access-token resurrection after A to B to A. Other sessions remain independent.

Refresh validates signature, purpose, identity, stored hash, expiry and ownership before recovery. Reuse is checked first and revokes the affected family and sessions. Valid proof for a role-less or invalid-role Session produces only a restricted, same-Session recovery challenge after consumption. Normal requests never choose a fallback role. Role switching and selection revalidate assignments under locks; user-role updates use the same account locking discipline, and role deletion serializes with selection via role locks.

User CRUD accepts `roleIds`; the existing `roleId` is an input alias only. Duplicate/ambiguous inputs are rejected, omission preserves links, empty arrays follow authorization and final-active-super-admin protection, and reactivation preserves the original link identity/creation time. User lists eagerly load roles rather than querying per returned user. Safe responses expose `roles`, not an ambiguous primary singular role. Existing unified Person input, legacy input compatibility, password protections and identity-proof invalidation remain in place. Assignment authority is based on the actor's selected role; existing self-assignment and escalation checks remain.

Website authentication retains its independent flow, tokens, sessions and account context. It has no role-selection routes. Both wrong-context directions are covered in the isolated suites/runtime. The development database contains no WebsiteUser, so no Website account or credentials were invented for the live smoke.

## Verification evidence

| Check | Command / source | Result |
| --- | --- | --- |
| Full unit suite | `npm test -- --runInBand` | **35 suites, 318 tests passed** |
| Full E2E suite | `npm run test:e2e` | **32 suites, 576 tests passed** |
| Formatting | `npm run format:check` | PASS |
| Lint | `npm run lint` | PASS, zero warnings |
| Type checking | `npm run typecheck` | PASS |
| Schema | `npm exec -- prisma validate` | PASS |
| Build | `npm run build` | PASS |
| Compiled HTTP runtime | `npm run test:runtime` | **113 operations, 1,031 real HTTP cases passed** |
| Development authentication smoke | `npm exec -- tsx test/multi-role-development.ts smoke` | **23 requests passed**, owned Session revoked |
| Development preservation | `npm exec -- tsx test/multi-role-development.ts verify` | PASS, 14 migrations, original rows/files preserved |
| Live Swagger | HTTP `/swagger-json` and Swagger assets | Exact spec parity, 113 unique operations, 15 Persian tags, assets HTTP 200 |

The completed unit/E2E run from the previous engineer was collected rather than duplicated: `C:\Users\mahmu\.local\share\opencode\shell\cf649ee0160683726e47f2f5a8b145ff3ffadc9e\sh_24ef806ba001FrowwhwjUuy1XO.out`. Both complete summaries are present in that file. Its full E2E suite includes `test/multi-role-migration.e2e-spec.ts`, which uses a guarded disposable legacy database to verify backfill/preservation, refusal of ungated contract SQL, refusal without code verification and successful gated contract.

The new focused coverage is in `src/scripts/multi-role-deployment.spec.ts`, `test/multi-role-auth.e2e-spec.ts`, `test/multi-role-users.e2e-spec.ts`, `test/multi-role-migration.e2e-spec.ts` and `test/fixtures/multi-role-runtime.ts`. Existing auth, JWT, user, migration, seed and compatibility suites/harnesses were adapted to the selection contract. Coverage includes one-role selection, selected-only permissions, challenge replay/expiry/concurrency, invalid roles/account state, assignment loss and refresh recovery/reuse, A to B to A, session independence, role-link reconciliation, selected-role assignment authority and migration preservation. Existing runtime flows exercise OTP/first-password selection and the original business operations through actual HTTP.

The compiled runtime used an ephemeral loopback listener and the guarded test database/storage. Only its outbound SMS adapter was replaced. Its operation-by-operation report is `doc/reports/api-runtime-latest.md`; the listener was closed after that run. No paid SMS was sent.

During this continuation, the only test-file corrections were formatting in `src/modules/auth/jwt.strategy.spec.ts` and `test/fixtures/auth.helper.ts`. No production behavior was rewritten. The development helper gained additional verification assertions: exact selected-role permissions, original sessions still role-less, companion reads and conditional live switching. Formatting, lint and typecheck were rerun successfully after those changes, and the helper itself passed against development.

## Controlled development migration

The immutable baseline was captured at `2026-12-07T05:20:39.942Z` in `storage/multi-role-development-verification.json`. The original `before` fingerprints and assignment list were retained when stage/smoke evidence was added. `storage/multi-role-before.dump` remains the original **93,921-byte** custom backup. Its table inventory was readable with `pg_restore --list`; **a full restore rehearsal was not performed**.

The fixed legacy cutoff remains **`2026-12-05T19:02:08.167Z`**. No existing migration source/checksum was rewritten, and no identity cutover was rerun.

Executed in order after the full test/runtime/code gates:

1. Stop only the identified old API issuer.
2. `npm exec -- tsx test/multi-role-development.ts expand --issuer-stopped` -> `backfill-verified`, original rows preserved.
3. `npm exec -- tsx test/multi-role-development.ts contract --issuer-stopped --code-and-tests-verified` -> `contract-verified`, original rows preserved.
4. Start the fresh compiled API and run `smoke`, followed by `verify`.

Applied migrations:

- `20261207000000_multi_role_expand`
- `20261207001000_multi_role_backfill`
- `20261207002000_multi_role_contract`

The old `users.role_id` column was removed only by gated contract. The original assignment was copied to `user_roles` with exact original User timestamps. All **15 original Sessions still have null `active_role_id`** and unchanged original fingerprints; no bulk revocation, default role, credential change or refresh-proof rewrite occurred.

| Development data | Before | After |
| --- | ---: | ---: |
| Applied migration records | 11 | 14 |
| Persons / ADMIN users / Website users | 1 / 1 / 0 | 1 / 1 / 0 |
| Roles / permissions / role-permission links | 3 / 46 / 58 | 3 / 46 / 58 |
| UserRole links | 0 | 1 |
| Companies / representatives | 43 / 0 | 43 / 0 |
| Cities / fields / positions / units | 24 / 18 / 3 / 25 | 24 / 18 / 3 / 25 |
| Personnel / relationships / companion links | 0 / 0 / 0 | 0 / 0 / 0 |
| File records / OTP rows | 0 / 0 | 0 / 0 |
| Sessions | 15 | 16 |
| Refresh tokens | 19 | 21 |
| Auth challenges | 0 | 1 |

The extra challenge, Session and two refresh rows belong only to the live smoke. The new Session is revoked; refresh after logout was rejected. Every original row remained present with the same preserved fingerprint. No fake Person, user, role, company, assignment or phone number was created. No seed was run against development.

The live smoke verified password -> restricted proof without access/refresh -> rejection of proof on normal API -> explicit assigned-role selection -> selected-role `me` and exact current DB permissions -> read-only user/company/reference/personnel/companion resources -> refresh -> logout/revoked refresh. ADMIN access and refresh were rejected by Website context. The existing account has **one** usable role, so live switching to a second role was inapplicable; switching and other-session independence were verified on isolated fixtures. An original raw legacy refresh token was unavailable, so legacy recovery was verified in isolation, not claimed as a live development exercise.

## Review verdict and follow-ups

**Focused self-review: PASS; no blocking finding.** No nested reviewer was spawned, following the explicit depth-one/self-review instruction. This is not an independent-reviewer verdict.

Non-blocking observations: the existing PostgreSQL adapter/test path emits a `pg` deprecation warning about concurrent `client.query()` use, and the test runner emits its existing experimental VM-modules warning. All recorded suites/runtime checks passed; these warnings were not suppressed and unrelated refactoring was not undertaken.

Intentional breaking contracts are documented in Persian in `doc/24-multi-role-authentication.md`: ADMIN primary authentication now requires selection, user responses return role arrays, normal old ADMIN sessions require secure refresh/reselection, and switching requires replacing the token pair. Consumers must implement those states. No frontend changes were authorized or made; the pre-existing untracked `code/admin/` directory was left untouched.

Post-contract recovery must use compatible code/forward repair. The old single-role binary must not be restarted against this schema. The backup was retained; no automatic restore or lossy collapse to a single role was attempted.

No branch/worktree, commit, push, PR, reset or history rewrite was performed. Existing uncommitted Person, Personnel, Companion, Swagger and other work was preserved. Any staging/production rollout, full restore rehearsal or frontend integration remains a separate task.
