# SportsAdmin

An Angular admin application. The UI is built with **NG-ZORRO** components, styled with **Tailwind CSS utilities**, and the interface is **Persian / RTL** by default.

Current architecture and development guides (Persian): [Architecture](docs/ARCHITECTURE.md), [API guidelines](docs/API-GUIDELINES.md), [Feature development](docs/FEATURE-DEVELOPMENT.md). OpenAPI generates both the contract types and client. Run `npm run lint`, `npm run typecheck`, `npm run test:run`, `npm run test:architecture`, `npm run generate:api:check`, and `npm run build:production` from this directory. Current validation evidence and remaining debt are recorded in the architecture guide; older snapshots below are historical.

## Stack and versions

| Technology                             | Version (declared in `package.json`) |
| -------------------------------------- | ------------------------------------ |
| Angular (core/common/router/forms/…)   | `^22.2.0`                            |
| Angular CLI / build                    | `^22.2.3`                            |
| NG-ZORRO (`ng-zorro-antd`)             | `^22.2.0`                            |
| `@ant-design/icons-angular`            | `^22.1.1`                            |
| `@angular/cdk`                         | `^22.0.0`                            |
| `@ngrx/signals`                        | `^22.0.1`                            |
| Tailwind CSS (v4, CSS-first)           | `^4.1.12`                            |
| `@tailwindcss/postcss`                 | `^4.1.12`                            |
| `date-fns`                             | `^4.4.0`                             |
| `vazirmatn` (self-hosted Persian font) | `^33.0.3`                            |
| Package manager                        | `npm@11.7.0`                         |

Unit tests run with **Vitest** via the `@angular/build:unit-test` builder — not Jest or Karma.

## Development server

```bash
npm start
```

This runs `ng serve --port 4500`. Navigate to `http://localhost:4500/`. The app reloads automatically when you change a source file.

## Division of responsibility

This project has a strict split, and it is not a matter of taste:

- **Tailwind CSS is for utility classes only.** Compose layout, spacing, typography and colour utilities directly in templates.
- **NG-ZORRO is for UI components.** Use `nz-*` components for buttons, cards, inputs, selects, icons and overlays.

Do **not** author custom CSS component classes — no `@apply`-based `.btn-*`, `.card-*` or similar. Compose utilities in the template instead. The codebase currently contains zero `@apply` and zero `!important`, and that is deliberate: when a style conflict appears, fix the layer ordering or use a different utility rather than escalating specificity.

## The CSS layer contract

`src/styles.css` is the single place where global style ordering is decided:

```css
@layer theme, base, components, utilities;

@import 'vazirmatn/Vazirmatn-font-face.css';

@theme {
  --font-sans: 'Vazirmatn', system-ui, -apple-system, sans-serif;
}

@import 'tailwindcss/theme.css' layer(theme);
@import 'tailwindcss/preflight.css' layer(base);
@import 'ng-zorro-antd/ng-zorro-antd.min.css' layer(components);
@import 'tailwindcss/utilities.css' layer(utilities);
```

This ordering buys three guarantees:

1. **Preflight cannot break Ant Design.** Tailwind's base reset sits in `base`, below NG-ZORRO's `components` layer, so Ant Design's borders, button styling and SVG handling survive.
2. **NG-ZORRO wins over the reset.** Component styles take precedence over preflight without any `!important`.
3. **Tailwind utilities win over NG-ZORRO.** `utilities` is the last layer, so a utility class applied to a component overrides that component's own styling.

> **Warning:** an _unlayered_ stylesheet outranks every layer in the cascade. Importing any third-party CSS without an explicit `layer()` will silently defeat every Tailwind utility override in the app. Always import third-party CSS into a named layer.

## Persian / RTL

The application is RTL-only; there is no language toggle.

- `src/index.html` is `<html lang="fa" dir="rtl">`.
- `src/app/app.config.ts` provides `provideNzI18n(fa_IR)`, `provideNzDateFnsAdapter({ locale: faIR, firstDayOfWeek: 6 })`, `provideNzIcons([...])` and a static CDK `Directionality` of `rtl`.

When writing templates:

- Use **logical** spacing utilities: `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `rounded-s-*`.
- Never use physical ones: `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`.
- Prefer `gap-*` over `space-x-*`, which assumes a left-to-right flow.

Overlay components (select, dropdown, tooltip, datepicker) inherit direction from the static `Directionality` provider, so they anchor correctly in RTL without per-component work.

### Adding a new icon

Icons are registered explicitly, not auto-loaded. Add the icon to the `icons` array and its import in `src/app/app.config.ts`; otherwise the `nz-icon` renders empty.

## Adding an NG-ZORRO component

Import the specific `Nz*Module` into the standalone component that needs it:

```ts
@Component({
  imports: [NzButtonModule, NzCardModule],
  // ...
})
```

There is no NgModule barrel file and none should be created — Angular 22 standalone components are the convention here.

## Building

```bash
npm run build
```

Artifacts are written to `dist/`.

### Bundle budget

Production budgets in `angular.json` are `initial: { maximumWarning: "1.5MB", maximumError: "2MB" }` (plus `anyComponentStyle: 4kB/8kB`). These are deliberately higher than the Angular CLI defaults because NG-ZORRO's full stylesheet is roughly 566 kB and the initial bundle sits around 1.02 MB. Do not lower them without first removing that weight.

## Running unit tests

```bash
npm test                 # watch mode
npm test -- --no-watch   # single run, for CI
```

The current suite is 3 spec files with 15 tests.

## State management

`src/app/store/counter.store.ts` is the reference implementation for `@ngrx/signals`. It uses `signalStore` with `withState`, `withComputed` and `withMethods`, registered `providedIn: 'root'`. Follow that shape for new stores: state and updaters in the store, no business logic in components.

## Assets

`angular.json` copies `@ant-design/icons-angular/src/inline-svg/**` into `/assets/`. Removing that asset entry breaks icon rendering.

## Additional resources

For Angular CLI command references, see the [Angular CLI documentation](https://angular.dev/tools/cli).
