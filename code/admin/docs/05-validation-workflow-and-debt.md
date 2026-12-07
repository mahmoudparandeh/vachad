# Validation workflow and known debt

## Declared commands

**Verified from `package.json`:**

```bash
npm start        # ng serve --port 4400
npm run build    # ng build
npm test         # ng test
npm run test:run # vitest run
npm run test:e2e # playwright test
```

`angular.json` declares `build`, `serve`, and `test` targets for the `sports-admin` project. Production build budgets are configured in `angular.json` with a 1.5 MB initial warning and 2 MB initial error threshold, plus component-style budgets.

## Recommended pre-review workflow

**Guidance:** run these checks from `code/admin` after a feature change:

```bash
npm run build
npm run test:run
npm run test:e2e
```

For release-oriented checking, also run the Angular production configuration explicitly:

```bash
npx ng build --configuration production
```

The repository currently has no admin `lint` or `typecheck` script, so those checks should be added before treating the workflow as a complete CI gate.

## Test coverage evidence and limitations

**Verified strengths:** the source contains many unit/component specs, recent import/export tests use Testing Library and `HttpTestingController`, and Playwright tests exist under [`e2e-tests`](../e2e-tests).

**Verified blockers:**

1. [`vitest.config.ts`](../vitest.config.ts) references `src/setup-tests.ts`, but that file was not found.
2. [`feature/auth/page/login/login.spec.ts`](../src/app/feature/auth/page/login/login.spec.ts) targets an older `Login`/`Auth` API and uses `jest.fn()` while the project is configured for Vitest.
3. [`README.md`](../README.md) reports an outdated three-spec/15-test snapshot.

These were identified statically; tests were intentionally not executed during the read-only evaluation.

## Known architectural and technical debt

### API contract and generated client

No generated admin API client was found. Feature services directly construct URLs and hand-write response/request models. The backend does provide OpenAPI configuration and decorators, so contract generation is a practical future improvement rather than an invented API requirement.

### Dependency direction

`core/service/session.service.ts` imports the auth feature. This makes core depend on a lazy feature and should be corrected before adding more cross-feature dependencies.

### CRUD wiring reviewed

**Verified current behavior:** Company edit maps the selected record's actual `company.id` into the form value ([`company-container.ts`](../src/app/feature/configuration/component/company/company-container/company-container.ts#L190-L201)). City and Field confirmation handlers delegate to list methods that call their corresponding delete service and refresh the list ([`city-container.ts`](../src/app/feature/configuration/component/city/city-container/city-container.ts#L130-L140), [`city-list.ts`](../src/app/feature/configuration/component/city/city-list/city-list.ts#L124-L134), [`field-container.ts`](../src/app/feature/configuration/component/field/field-container/field-container.ts#L135-L145), [`field-list.ts`](../src/app/feature/configuration/component/field/field-list/field-list.ts#L123-L132)).

**Confirmed bug:** Role confirmation delegates to `RoleList`, but [`role-list.ts`](../src/app/feature/configuration/component/role/role-list/role-list.ts#L20-L23) imports and injects `UnitService`, then calls `unitService.delete(data.id)` in its delete method ([`role-list.ts`](../src/app/feature/configuration/component/role/role-list/role-list.ts#L124-L132)). This sends a role ID through the unit service rather than the role service. Inject `RoleService` and add a test asserting the roles endpoint is called.

### Request concurrency

Configuration stores use `mergeMap` for list loading. Rapid filter/page changes can race. Prefer `switchMap` for latest-request-wins queries unless concurrency is explicitly required.

### Error and observability consistency

Auth pages contain empty catches. The global interceptor uses untyped error payload access and a bare `any` session parameter. Some production files also use `console.log`/`console.error`. Unexpected failures should reach the application error handler without exposing sensitive values.

### Type safety

Production utilities and the Excel service use many `any` values. The root TypeScript configuration enables several strict Angular compiler options but does not explicitly declare full TypeScript `strict` mode. New code should use `unknown`, generics, and domain types instead of extending this pattern.

### Accessibility and shell duplication

Some header/sidebar navigation items are non-semantic clickable divs, while the import/export flow demonstrates stronger focus and ARIA handling. Desktop and mobile shell markup also duplicates navigation concerns. Improve semantics incrementally before considering a larger layout rewrite.
