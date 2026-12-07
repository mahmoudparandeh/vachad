# UI, forms, modal, upload, and table patterns

## UI stack and RTL

**Verified:** the application uses NG-ZORRO for UI controls and Tailwind utilities for layout/styling. [`src/index.html`](../src/index.html) sets `lang="fa"` and `dir="rtl"`; [`app.config.ts`](../src/app/app.config.ts) provides Persian NG-ZORRO/date configuration.

Use existing tokens and component imports before adding custom controls. Keep logical spacing utilities in new RTL templates.

## Forms

Current forms use Angular Signal Forms. A representative structure is:

```ts
private readonly model = signal({ name: '', status: 1 });

protected readonly form = form(this.model, (path) => {
  required(path.name, { message: '...' });
});
```

Verified examples:

- multi-step auth and OTP: [`login.ts`](../src/app/feature/auth/page/login/login.ts);
- parent/status validation: [`city-form.ts`](../src/app/feature/configuration/component/city/city-form/city-form.ts);
- conditional company parent and representatives: [`company-form.ts`](../src/app/feature/configuration/component/company/company-form/company-form.ts).

Pitfalls:

- keep the form model separate from the server DTO when local drafts exist;
- do not submit a request while a nested modal/upload is still active;
- verify that edit forms carry the actual entity ID, not a type/level/status value;
- replace empty async `catch` blocks with visible error state.

## Modal, drawer, and confirmation patterns

**Verified:** CRUD forms commonly use NG-ZORRO drawers. [`ConfirmService`](../src/app/pattern/confirm/service/confirm.ts) selects a modal or drawer based on viewport width. Import/export and company representative forms use `NzModalService`.

Useful existing behaviors:

- `takeUntilDestroyed` is used for modal close subscriptions in newer containers;
- active modals are destroyed from container teardown;
- city/company import-export restores focus to the triggering button after close;
- import/export sets modal ARIA labelling and preview focus in [`import-export.ts`](../src/app/pattern/export/component/import-export/import-export.ts).

Guidance for new overlays:

- give the dialog a visible title and accessible name;
- prevent accidental dismissal while an upload or parse operation is active;
- restore focus to the trigger;
- keep modal/drawer submission loading scoped to that action.

## Import/export lessons

The recent import/export implementation is browser-only and intentionally preview-oriented:

- [`ExcelService`](../src/app/pattern/export/service/export.ts) supports XLSX, XLS, and CSV;
- default limits are 10 MB and 10,000 data rows;
- headers are matched by normalized names and aliases;
- imported rows are validated before being returned;
- the preview displays row errors and caps visible errors at 20;
- export only receives the rows supplied by the caller, commonly the current page;
- the configuration containers explicitly tell users that local import preview does not persist data to the server;
- the `xlsx` dependency is dynamically imported.

Do not describe local preview as server import. If server persistence is added later, make that a separate explicit action with its own API/loading/error state.

## Company representatives

**Verified:** [`company-form.ts`](../src/app/feature/configuration/component/company/company-form/company-form.ts) opens a nested user form, rejects duplicate mobile/national ID values within the current form, and stores new representatives as local drafts. Drafts have no server ID, and `onSubmit` blocks submission while drafts exist; only saved representatives are included in the emitted payload.

This is useful protection against accidentally sending local draft objects as persisted users, but it is also a workflow pitfall: the UI must make the draft/save/deselect action clear.

## File upload

`UploadFileComponent` and `FileUploadService` support direct uploads, progress events, downloads, and chunked uploads. See:

- [`ui/upload-file/upload-file.component.ts`](../src/app/ui/upload-file/upload-file.component.ts)
- [`core/service/file-upload.service.ts`](../src/app/core/service/file-upload.service.ts)

Pitfalls include untyped upload event values, manual subscriptions in older code, and cancellation/retry complexity in chunked uploads. Keep upload progress, cancellation, and failure feedback explicit.

## Tables and responsive behavior

Configuration lists use server-side pagination through `NzTableQueryParams`, signal-backed data/loading state, row selection, and action events. See [`city-list.ts`](../src/app/feature/configuration/component/city/city-list/city-list.ts).

On mobile, table rows are transformed into card-like blocks by global `.mobile-cards` CSS in [`src/styles.css`](../src/styles.css). New tables should provide `data-label` values for mobile cells, preserve column/header semantics, and ensure action buttons have accessible labels.

## Accessibility pitfalls observed

- Some navigation items are clickable `<div>` elements with `routerLink` rather than native links/buttons: [`layout/sidebar-menu.html`](../src/app/layout/sidebar-menu/sidebar-menu.html), [`layout/header.component.html`](../src/app/layout/header/header.component.html).
- Several table icon-only action buttons do not declare an explicit accessible name: [`city-list.html`](../src/app/feature/configuration/component/city/city-list/city-list.html).
- The newer import/export flow is a stronger reference for labels, focus, live status, and keyboard-accessible preview behavior.

