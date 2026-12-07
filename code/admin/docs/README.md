# Sports Admin documentation

This directory documents the Angular admin application as it exists in the repository. Statements marked **Verified** are based on inspected source/configuration. Statements marked **Guidance** are recommended conventions and are not claims about behavior that currently exists.

## Contents

1. [Project map](./01-project-map.md)
2. [Adding a feature](./02-new-feature.md)
3. [State, API, and data flow](./03-state-api-data-flow.md)
4. [UI, forms, modal, upload, and table patterns](./04-ui-forms-modals-tables.md)
5. [Validation workflow and technical debt](./05-validation-workflow-and-debt.md)
6. [Lessons and future-agent checklist](./06-lessons-and-checklist.md)

## Verified stack

- Angular `^22.2.0`; Angular CLI/build `^22.2.6`.
- NG-ZORRO `^22.2.0`, Angular CDK `^22.2.6`, and `@ngrx/signals` `^22.0.1`.
- Tailwind CSS v4, TypeScript `~6.0.2`, RxJS `~7.8.0`.
- Vitest `^5.0.0` and Playwright `^1.65.1` are declared in `package.json`.
- The package manager is declared as npm `11.7.0`.
- The interface is Persian/RTL by default (`src/index.html`).

## Important scope note

The admin currently has no discovered `src/app/shared/` directory and no discovered generated API client. Reusable generic UI is under `src/app/ui`; reusable business patterns are under `src/app/pattern`. The backend exposes OpenAPI metadata under `code/api/config/openapi.ts`, but the admin currently calls `HttpClient` directly from feature services.

