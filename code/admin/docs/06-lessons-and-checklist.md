# Lessons learned and future-agent checklist

## Lessons learned

1. **Read the model before wiring edit behavior.** Company `id` and hierarchy `type` are different fields; using the wrong one creates a valid-looking but incorrect update request.
2. **A confirmation dialog is not a completed delete.** Verify the post-confirmation service/store call and list refresh for every entity.
3. **Local import is not server import.** The current Excel flow validates and previews rows in the browser; it deliberately does not persist them.
4. **Nested representative drafts need a clear lifecycle.** Company forms reject duplicate mobile/national IDs and hold new representatives locally until the draft workflow is explicitly resolved.
5. **Latest-request-wins matters for admin filters.** Search, pagination, and filter changes can overlap; avoid stale responses replacing current data.
6. **Modern Angular APIs do not replace boundary discipline.** Signals, Signal Forms, and SignalStore are useful, but feature/core direction, typed errors, and contract ownership still need explicit enforcement.
7. **A large test count is not enough.** The repository has broad specs, but stale auth tests and a missing Vitest setup file must be repaired before relying on the suite as a gate.

## Checklist before changing the admin

### Understand the boundary

- [ ] Identify the owning `feature/<name>` folder.
- [ ] Check whether the route is lazy-loaded.
- [ ] Reuse `ui` for generic controls and `pattern` for reusable business interactions.
- [ ] Do not make `core` import a feature.
- [ ] Confirm whether a generated API client exists before adding a new service; currently none was found.

### Implement safely

- [ ] Define typed request/response/form/action models.
- [ ] Use the existing Signal Forms pattern for new complex forms.
- [ ] Keep view state local and server state in an intentionally scoped store.
- [ ] Use latest-request-wins behavior for search/filter/pagination.
- [ ] Preserve actual entity IDs through edit flows.
- [ ] Implement and test the real delete call after confirmation.
- [ ] Represent loading, empty, error, and success states explicitly.
- [ ] Do not add empty catches, raw server-message rendering, or sensitive logging.

### Verify the UI

- [ ] Use native links/buttons for navigation/actions.
- [ ] Give every input a visible label and every icon-only action an accessible name.
- [ ] Preserve RTL logical spacing and existing NG-ZORRO/Tailwind conventions.
- [ ] Check desktop and mobile shell behavior.
- [ ] For tables, provide mobile `data-label` values and preserve headers.
- [ ] For modals/drawers, verify title, focus restoration, keyboard dismissal, and busy-state locking.
- [ ] For uploads/imports, verify size/type limits, progress, cancellation, parse errors, and whether data is local-only or persisted.

### Validate the change

- [ ] Update or add behavior-focused component/service tests.
- [ ] Use Testing Library roles/labels where practical.
- [ ] Mock HTTP through Angular HTTP testing utilities.
- [ ] Run the build and the relevant test commands from [`validation workflow`](./05-validation-workflow-and-debt.md).
- [ ] Check route paths, imports, and links in this documentation after moving files.
- [ ] Report known blockers instead of claiming a passing quality gate that was not verified.
