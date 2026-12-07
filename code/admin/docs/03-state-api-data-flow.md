# State, API, and data flow

## Application startup

1. [`src/main.ts`](../src/main.ts) calls `bootstrapApplication(App, appConfig)`.
2. [`app.config.ts`](../src/app/app.config.ts) registers the router, HTTP client, interceptor, NG-ZORRO locale/icons/date adapter, and store devtools.
3. [`App`](../src/app/app.ts) initializes device detection through [`ConfigStore`](../src/app/core/store/config.store.ts).
4. [`MainComponent`](../src/app/layout/main/main.component.ts) chooses the desktop/mobile shell and exposes the router outlet.

## HTTP flow

**GET/read flow:**

```text
page/component -> feature SignalStore -> typed feature service -> HttpClient
  -> globalInterceptor -> backend /api/v1 route
```

The store owns GET list/detail calls and their loading/data/error/pagination state. UI dispatches store methods and consumes selectors. The store is the only caller of the feature service's `list()` and `get()` methods.

**Mutation flow:**

```text
page/form/list component -> typed feature service create/update/delete -> HttpClient
  -> globalInterceptor -> backend /api/v1 route
```

Mutations remain in the UI caller per the established `CityFormDrawer`/`CityList` pattern; callers manage operation state, confirmation, feedback, and refresh. Do not put write methods in a feature store unless a task explicitly changes this rule.

**Verified:** the interceptor adds a bearer authorization header when a token exists and adds the application version header. It handles common statuses including 400/422, 401, 403, 404, 500, and 504. See [`http.interceptors.ts`](../src/app/core/interceptor/http.interceptors.ts).

**Verified:** feature services currently construct endpoint URLs manually. Examples include [`AuthService`](../src/app/feature/auth/service/auth.ts) and [`CityService`](../src/app/feature/configuration/service/city.ts).

**Backend evidence:** API routes are grouped under `/api/v1` in [`code/api/start/routes.ts`](../../api/start/routes.ts), and OpenAPI is configured in [`code/api/config/openapi.ts`](../../api/config/openapi.ts). The backend uses bearer token authentication for its default API guard.

## Session and authorization flow

[`SessionService`](../src/app/core/service/session.service.ts):

- stores token, user, roles, permissions, and expiry data in `localStorage`;
- mirrors token/user/role/permission state with Angular signals;
- exposes `loggedInSignal`, role checks, and permission checks;
- is used by [`authGuard`](../src/app/core/guard/auth.guard.ts) and [`hasLoggedInGuard`](../src/app/core/guard/has-logged-in.guard.ts).

**Security trade-off:** this matches the backend bearer-token API, but a bearer token in `localStorage` is exposed to JavaScript and therefore sensitive to XSS. A future security decision should consider an httpOnly session/BFF arrangement or document the accepted threat model and hardening controls.

## Feature store flow

Configuration stores follow this read-state shape (many existing stores use `QueryBuilder`; a feature may construct typed `HttpParams` directly inside its store when that better matches its request contract):

```text
container/list/form
  -> store.loadList({ storeId, params })
  -> QueryBuilder
  -> service.list(HttpParams)
  -> patch signal state
  -> computed selectors
  -> template
```

**Verified:** stores use `ResourceState` with `data`, `loading`, `error`, `params`, and optional pagination metadata. They expose selectors such as `selectListData`, `selectListMeta`, and `isListLoading`.

**Verified:** stores are root-provided and keep keyed records such as `lists: Record<string, ...>`. List/detail GET calls use request tokens so only the latest request for a key can update state; the implementation may use `mergeMap`, but token checks prevent stale responses from winning. `CityStore` is the preferred reference for this convention.

**Guidance:** keep request state feature-specific, use a stable `storeId`, clear request tokens/state when appropriate, and do not let components call service GET methods directly. Components may call typed service mutations directly as described above.

## Error contract

The interceptor currently shows user messages and rethrows errors. Some components then swallow the error in an empty `catch`. A safer flow is:

```text
HTTP error
  -> typed interceptor mapping
  -> feature receives typed error
  -> inline/action-specific feedback
  -> unexpected error reaches ErrorHandler/logging
```

Do not display raw server payloads by default, and do not log tokens, form values, or workbook contents.
