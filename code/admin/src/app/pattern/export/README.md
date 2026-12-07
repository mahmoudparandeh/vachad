# Import/export modal

Open the standalone `ImportExport` component with `NzModalService`. The existing
`ExcelService` handles local files; the modal does not save imported rows to an API.

```ts
import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ImportExport } from './component/import-export/import-export';
import { ImportExportData, ImportExportResult } from './model/import-export.model';

interface Row {
  name: string;
}

const modalService = inject(NzModalService);
const destroyRef = inject(DestroyRef);
const ref = modalService.create<ImportExport<Row>, ImportExportData<Row>, ImportExportResult<Row>>({
  nzTitle: 'ورود و خروج اطلاعات',
  nzContent: ImportExport,
  nzDirection: 'rtl',
  nzCentered: true,
  nzData: {
    columns: [{ key: 'name', header: 'نام', required: true }],
    rows: [{ name: 'نمونه' }],
    exportOptions: { fileName: 'اطلاعات', sheetName: 'اطلاعات' },
  },
});

// ref.afterClose completes when the modal closes.
ref.afterClose.pipe(takeUntilDestroyed(destroyRef)).subscribe((result) => {
  if (result?.action === 'import') {
    // Show result.result.data as a local, unsaved preview in the calling feature.
  }
});
```

- `rows` is optional; export is disabled when there are no rows.
- Import accepts `.xlsx`, `.xls`, and `.csv` (case-insensitive). The extension and
  size are checked before calling the service. Defaults are 10 MB and 10,000 rows;
  `importOptions` are forwarded unchanged, including sheet name and custom limits.
- The NG-ZORRO `nz-upload` picker is local-only: `nzBeforeUpload` always returns
  `false`, preventing automatic HTTP upload. Selection does not read or parse the
  file; importing starts only when the user submits. No upload endpoint is configured.
- Selecting another file replaces the single selection. The labelled remove button
  clears the selection, read progress, and file/row errors without closing the modal
  or changing an existing feature preview. Focus returns to the picker, and import
  stays disabled until a file is selected again (including the same file).
- `columns` (including transforms/validators), `rows`, and all `exportOptions` are
  delegated to `ExcelService`. Export defaults to `rtl: true`; callers can override it.
- Invalid imports stay open with Persian feedback. No partial rows are returned.
- Empty sheets, missing headers, or any row error prevent a successful import.
  The first 20 row errors are shown with their row/column locations. Built-in
  validation messages are translated; other callback errors use a generic Persian
  message rather than exposing raw exception text or cell values.
- Unexpected failures are reported to Angular's `ErrorHandler` with operation-only
  context (no workbook contents), and the same action can be retried.
- Successful export closes with `{ action: 'export' }`; successful import closes
  with `{ action: 'import', result }`. Cancellation returns `undefined`.
- The component supplies its own footer. Closing by backdrop, Escape, or the close
  button is disabled while a file operation is running and restored afterward.
- File selection, replacement, removal, and operation changes are also disabled
  throughout local reading and workbook processing.
- Submit stays locked during the successful close animation to avoid duplicate downloads.
- Pass `nzDirection: 'rtl'` when creating the modal so the overlay is RTL from
  creation. The component adds a dialog name, `aria-modal`, labelled file errors,
  RTL content, and responsive Tailwind utility styling; no route or demo is registered.

## Local read progress

`ExcelService.importFromExcel(file, columns, options?, onReadProgress?)` accepts an
optional fourth callback, `(percent: number) => void`. This is backward-compatible:
existing two- or three-argument calls retain the `file.arrayBuffer()` read path and
the same result/validation contract. No API or network upload is involved.

The modal supplies this callback to use `FileReader.readAsArrayBuffer()`. Percentages
come from computable browser `progress` events (`loaded / total` bytes), not a timer
or simulated upload. Reading is indeterminate until a computable event arrives;
successful byte reading reports 100%. Read errors and aborts reject the import.

100% means only that local byte reading has finished, **not** that import is complete.
The modal then removes the determinate progress bar and shows a separate indeterminate
processing status while XLSX parsing, header matching, coercion, and row validation run.
The service yields a paint before this processing; parsing is still synchronous on
the main thread, with no invented processing percentage. Validation failures keep
the dialog open, reset progress, and allow retrying or removing the selected file.
