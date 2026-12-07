# Project map and boundaries

## Application shape

```text
src/
  main.ts
  app/
    app.ts, app.html, app.config.ts, app.routes.ts
    core/
    layout/
    ui/
    pattern/
    feature/
  environments/
  assets/
```

## Responsibility map

| Area | Verified responsibility | Key paths |
| --- | --- | --- |
| `app` | Bootstrap-facing shell, root routes, and provider composition. | [`src/app/app.ts`](../src/app/app.ts), [`app.config.ts`](../src/app/app.config.ts), [`app.routes.ts`](../src/app/app.routes.ts) |
| `core` | Cross-cutting guards, interceptor, session, device detection, pipes, models, stores, and utilities. | [`src/app/core`](../src/app/core) |
| `layout` | Eager visual frame: desktop/mobile header, sidebar, main outlet, and footer. | [`src/app/layout`](../src/app/layout) |
| `feature` | User-facing business flows. Current route features include auth, configuration, and dashboard. | [`src/app/feature`](../src/app/feature) |
| `ui` | Generic reusable controls such as icon, upload, search, breadcrumb, and bottom sheet. | [`src/app/ui`](../src/app/ui) |
| `pattern` | Reusable business interaction patterns: filtering, confirmation, and Excel import/export. | [`src/app/pattern`](../src/app/pattern) |
| `environment` | Build-time API URL/version values. | [`src/environments`](../src/environments) |
| `shared` | No directory with this name was found. Do not create a broad catch-all folder without a specific reuse case. | — |
| generated API | No generated client was found in the admin. Current feature services call `HttpClient` directly. | [`feature/auth/service/auth.ts`](../src/app/feature/auth/service/auth.ts), [`feature/configuration/service/city.ts`](../src/app/feature/configuration/service/city.ts) |

## Route boundaries

The root route configuration lazy-loads:

- [`feature/auth/auth.routes.ts`](../src/app/feature/auth/auth.routes.ts)
- [`feature/configuration/configuration.routes.ts`](../src/app/feature/configuration/configuration.routes.ts)
- [`feature/dashboard/dashboard.routes.ts`](../src/app/feature/dashboard/dashboard.routes.ts)

The configuration feature currently places company, unit, post, city, field, and role containers in one tabbed page. Those containers are imported by [`configuration.ts`](../src/app/feature/configuration/page/configuration/configuration.ts), rather than being separate child routes.

## Dependency direction

**Verified strength:** features use `ui` and `pattern` building blocks, and the app has a recognizable core/layout/feature separation.

**Verified limitation:** [`SessionService`](../src/app/core/service/session.service.ts) imports `AuthService` and auth models from `feature/auth`. This makes a core service depend on feature implementation and weakens lazy-feature isolation.

**Guidance:** keep the dependency direction from specific to general:

```text
feature -> pattern/ui/core -> Angular or third-party libraries
layout  -> ui/core
app     -> layout/core/feature route declarations
```

Do not make `core` import feature implementation. A future boundary rule should enforce this direction.

