# Adding a feature end-to-end

This is a practical guide for a new admin business flow. Existing code is not fully consistent, so each step distinguishes current evidence from recommended practice.

## 1. Create the feature boundary

**Guidance:** create a folder such as:

```text
src/app/feature/<feature-name>/
  <feature-name>.routes.ts
  page/
  component/
  model/
  service/
  store/
  pipe/
```

Put every routed page component beneath `page/` (for example `page/<page-name>/`). Keep reusable components, models, services, stores, and pipes in their matching peer folders; do not place pages at the feature root or under another feature. Keep each business feature independently lazy-loaded instead of nesting a new feature's route/page under an existing feature.

## 2. Add a lazy route

**Verified pattern:** root routes use `loadChildren`, and feature route files default-export a `Routes` array. See [`app.routes.ts`](../src/app/app.routes.ts) and [`configuration.routes.ts`](../src/app/feature/configuration/configuration.routes.ts).

**Guidance:** protect the feature with the existing functional [`authGuard`](../src/app/core/guard/auth.guard.ts) when it requires authentication. Add a breadcrumb in route data when the layout expects one.

For an independently navigable feature, add a sibling root route and a top-level navigation item with the feature's read permission. Do not put that item inside another feature's submenu/route. The backend remains authoritative; page actions should also use `appHasPermission` for create/update/delete UX.

**Settings reference structure:**

```text
feature/settings/
  settings.routes.ts                 # independently lazy-loaded at /settings
  page/settings-configurations/      # routed CRUD page and its local view/style
  model/configuration.model.ts       # typed API/form JSON shapes
  service/configuration.ts           # typed HttpClient transport wrapper
  store/configuration.store.ts       # GET list/detail only, state/selectors/race tokens
```

The Settings page is linked by a top-level `تنظیمات سامانه` navigation item requiring `configurations.read`; create/update/delete controls separately require their matching `configurations.*` permissions. It is not a tab or child route of `feature/configuration`.

## 3. Define the domain model

**Verified pattern:** configuration entities have local `model`, `enum`, and `const` files, for example [`city.model.ts`](../src/app/feature/configuration/model/city.model.ts) and [`city.enum.ts`](../src/app/feature/configuration/model/city.enum.ts).

**Guidance:** define request, response, form, and action-event shapes separately when their responsibilities differ. Do not use `any` to avoid modelling a response.

## 4. Add the API boundary

**Verified current implementation:** services such as [`CityService`](../src/app/feature/configuration/service/city.ts) inject `HttpClient`, build URLs from `environment.apiUrl`, and return typed `Observable`s.

**Guidance:** the preferred future flow is:

```text
backend OpenAPI document
  -> generated typed client
  -> small Angular wrapper service
  -> feature store/container
  -> presentational components
```

No generated client was found in the admin, so do not claim that one exists. If a new endpoint is absent from the backend contract, coordinate the backend change first rather than inventing a frontend type.

## 5. Follow the feature data-access convention

**Required read convention:** all API GET/read requests, including paginated lists and item details, are initiated through the feature's SignalStore. The page/component dispatches store methods and reads its loading/data/error/meta selectors; only the store calls the service's `list()` and `get()` methods. Keep the typed `HttpClient` wrapper in `service/` as the store's transport boundary.

**Required mutation convention:** follow the existing configuration feature pattern: create, update, and delete calls are made by the relevant page/form/list component through its typed feature service. Keep mutation busy state, duplicate-submit prevention, confirmation, feedback, and refresh in the caller; use `takeUntilDestroyed` for manual subscriptions. Do not add POST/PUT/PATCH/DELETE to the store unless a task explicitly establishes a different pattern.

**Verified evidence:** [`CityStore`](../src/app/feature/configuration/store/city.store.ts) owns `list()` and `get()` calls and exposes list/detail state/selectors. [`CityFormDrawer`](../src/app/feature/configuration/component/city/city-form-drawer/city-form-drawer.ts) invokes service `create()`/`update()`, while [`CityList`](../src/app/feature/configuration/component/city/city-list/city-list.ts) invokes service `delete()`. This read-via-store / write-via-service split is intentional for new features unless the caller requests a different convention.

Use local signals for view-only state such as drawer visibility, selected rows, form validation, and mutation busy state. Use `patchState` in stores, `rxMethod` for asynchronous read flows, and per-store-key request tokens where concurrent GET responses could otherwise overwrite newer state. Store errors should preserve safe status information for user-friendly 401/403/404/409/422 feedback; never display raw server payloads.

**Verified patterns:**

- Local signals and `computed()` are used in [`CityContainer`](../src/app/feature/configuration/component/city/city-container/city-container.ts).
- Signal stores use `withState`, `withMethods`, `rxMethod`, request tokens, and `ResourceState`; see [`city.store.ts`](../src/app/feature/configuration/store/city.store.ts).

Configuration stores are currently root-provided and partition state by `storeId`; use a stable feature-specific ID and make request completions latest-request-wins. `mergeMap` without token checks is not sufficient for search, sort, paging, or rapid detail navigation.

## 6. Build typed forms

**Verified pattern:** current auth, city, and company forms use Angular Signal Forms with `form()`, `required`, `minLength`, `pattern`, `validate`, and `submit()`.

Examples:

- [`login.ts`](../src/app/feature/auth/page/login/login.ts)
- [`city-form.ts`](../src/app/feature/configuration/component/city/city-form/city-form.ts)
- [`company-form.ts`](../src/app/feature/configuration/component/company/company-form/company-form.ts)

**Guidance:** every field should have a visible label, a typed model, field-level validation feedback, and a disabled/loading submission state. Keep business normalization at the boundary before sending a request.

## 7. Handle loading and errors

**Verified pattern:** stores expose loading/error state, and [`globalInterceptor`](../src/app/core/interceptor/http.interceptors.ts) maps common HTTP statuses to messages.

**Known limitation:** some auth flows use empty `catch` blocks. Do not copy that pattern. Preserve an actionable local error state and send unexpected errors through the application error handler/logging path.

## 8. Finish the UI and accessibility pass

Use NG-ZORRO components and existing Tailwind utility conventions. Use semantic links/buttons, visible focus states, labels for inputs, and explicit accessible names for icon-only actions. Check both desktop and mobile layouts because the application has separate mobile and desktop shells.

For new or reshaped interfaces, run the `ui-ux-pro-max` guidance for the detected stack and the relevant UX/accessibility outcomes. For table features, match the existing `city-list` convention: the first visible column is `سطر`, use one semantic field per column, and omit created/updated timestamps when they are not important to the task. For backend-paginated tables, use NG-ZORRO remote sorting (`nzSortFn="true"`) and map `nzQueryParams.sort` through the store/service request to backend `sortBy`/`order`; do not sort only the current page client-side or add a custom sort toggle.

This admin uses Tailwind CSS utilities for component styling. Do not add component `.css`/`.scss`/`.less` files or component-specific CSS rules for a new feature; use Tailwind utilities and existing shared UI components/design tokens. Leave global `src/styles.css` unchanged unless a genuinely global token or fix is required.

In Settings, the only sortable field is `key`: NG-ZORRO emits its `ascend`/`descend` order, the page maps that event to `sortBy=key` plus `order=asc|desc`, and the store sends it with `page`, `limit`, and optional `search` to `/api/v1/admin/configurations`. Row numbers are computed from server page index/size; `value` is formatted JSON in its own column. Created/updated timestamps are omitted because they are not essential to this configuration list.

## 9. Add tests

**Verified patterns:** many components have specs; recent import/export tests use Testing Library role/label queries and `HttpTestingController`, for example [`city-container.spec.ts`](../src/app/feature/configuration/component/city/city-container/city-container.spec.ts). Playwright tests live under [`e2e-tests`](../e2e-tests).

**Guidance:** test behavior through accessible queries, use request factories/builders, cover loading/error/success states, and verify create/edit/delete request IDs. First repair the known stale auth spec/tooling mismatch described in [validation and debt](./05-validation-workflow-and-debt.md).
