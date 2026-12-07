import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { ModalOptions, NzModalService } from 'ng-zorro-antd/modal';
import {
  ExcelColumn,
  ExcelImportOptions,
  ExcelImportResult,
  ExcelService,
} from '../../service/export';
import { ImportExport } from './import-export';
import {
  buildFile,
  buildImportResult,
  buildModalData,
  buildRowError,
  buildRowErrors,
  deferred,
  Row,
} from './import-export.test-data';

@Component({ template: '' })
class ImportExportTestHost {}

async function setup(data = buildModalData(), closeConfig: ModalOptions = {}) {
  const excel = {
    exportToExcel: vi.fn<ExcelService['exportToExcel']>().mockResolvedValue(undefined),
    importFromExcel:
      vi.fn<
        (
          file: File,
          columns: ExcelColumn<Row>[],
          options?: ExcelImportOptions,
          onReadProgress?: (percent: number) => void,
        ) => Promise<ExcelImportResult<Row>>
      >(),
  };
  const errors = { handleError: vi.fn() };
  const { fixture } = await render(ImportExportTestHost, {
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ExcelService, useValue: excel },
      { provide: ErrorHandler, useValue: errors },
    ],
  });
  const modal = TestBed.inject(NzModalService).create({ nzContent: ImportExport, nzData: data, nzNoAnimation: true, ...closeConfig });
  // Keep the closing view mounted so duplicate-submit behavior can be checked.
  vi.spyOn(modal, 'close').mockImplementation(() => undefined);
  await fixture.whenStable();
  return { modal, excel, errors, data };
}

describe('ImportExport', () => {
  it('offers an accessible NG-ZORRO file picker for spreadsheet selection', async () => {
    await setup();

    expect(screen.getByRole('button', { name: 'انتخاب فایل اکسل یا CSV' })).toBeTruthy();
    expect(screen.getByLabelText('فایل اکسل یا CSV')).toBeTruthy();
  });

  it('offers import and export choices in Persian', async () => {
    await setup();

    expect(screen.getByRole('radio', { name: 'ورود اطلاعات' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'خروجی اکسل' })).toBeTruthy();
  });

  it('associates an unsupported-file error with the file input before calling the service', async () => {
    const { excel, modal } = await setup();
    const input = screen.getByLabelText('فایل اکسل یا CSV');
    const picker = screen.getByRole('button', { name: 'انتخاب فایل اکسل یا CSV' });

    fireEvent.change(input, { target: { files: [buildFile('اطلاعات.pdf')] } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('فرمت فایل مجاز نیست');
    expect(picker.getAttribute('aria-invalid')).toBe('true');
    expect(picker.getAttribute('aria-describedby')?.split(' ')).toContain(alert.id);
    expect(excel.importFromExcel).not.toHaveBeenCalled();
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('downloads the provided rows and closes with an export result', async () => {
    const { excel, modal, data } = await setup();

    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(await screen.findByRole('button', { name: 'دریافت خروجی' }));

    await waitFor(() => expect(modal.close).toHaveBeenCalledWith({ action: 'export' }));
    expect(excel.exportToExcel).toHaveBeenCalledWith(data.rows, data.columns, { rtl: true });
  });

  it('returns valid imported rows to the caller', async () => {
    const { excel, modal } = await setup();
    const result = buildImportResult();
    const file = buildFile();
    excel.importFromExcel.mockResolvedValue(result);

    fireEvent.change(screen.getByLabelText('فایل اکسل یا CSV'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    expect(modal.close).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    await waitFor(() => expect(modal.close).toHaveBeenCalledWith({ action: 'import', result }));
  });

  it('shows local byte percentages separately from indeterminate workbook processing', async () => {
    const { excel, modal } = await setup();
    const pending = deferred<ExcelImportResult<Row>>();
    excel.importFromExcel.mockReturnValue(pending.promise);
    importFile();

    const report = excel.importFromExcel.mock.calls[0][3];
    report?.(25);

    const progress = await screen.findByRole('progressbar', { name: 'خواندن فایل در مرورگر' });
    expect(progress.getAttribute('aria-valuenow')).toBe('25');
    expect(screen.getByRole('status').textContent).toContain('25٪');
    expect(modal.close).not.toHaveBeenCalled();

    report?.(75);
    await waitFor(() => expect(progress.getAttribute('aria-valuenow')).toBe('75'));
    report?.(100);

    expect((await screen.findByRole('status')).textContent).toContain(
      'در حال بررسی ساختار و ردیف‌های فایل',
    );
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    pending.resolve(buildImportResult());
    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    await waitFor(() =>
      expect(modal.close).toHaveBeenCalledWith({ action: 'import', result: buildImportResult() }),
    );
  });

  it('keeps local reading indeterminate until a browser byte-progress event arrives', async () => {
    const { excel } = await setup();
    const pending = deferred<ExcelImportResult<Row>>();
    excel.importFromExcel.mockReturnValue(pending.promise);
    importFile();

    const progress = await screen.findByRole('progressbar', { name: 'خواندن فایل در مرورگر' });
    expect(progress.hasAttribute('aria-valuenow')).toBe(false);
    expect(screen.getByRole('status').textContent).toContain('در حال خواندن فایل در مرورگر');
    expect(screen.getByRole('status').textContent).not.toContain('٪');
    pending.resolve(buildImportResult({ data: [], totalRows: 0 }));
    await screen.findByRole('alert');
  });

  it('selects and replaces files locally without an automatic HTTP upload or early parsing', async () => {
    const { excel, modal } = await setup();

    selectFile(buildFile('first.csv'));
    selectFile(buildFile('second.csv'));

    expect(screen.getByText(/فایل انتخاب‌شده:/).textContent).toContain('second.csv');
    expect(screen.queryByText('first.csv')).toBeNull();
    expect(excel.importFromExcel).not.toHaveBeenCalled();
    expect(modal.close).not.toHaveBeenCalled();
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });

  it('removes the selected file without closing and returns focus to the picker', async () => {
    const { excel, modal } = await setup();
    selectFile();

    fireEvent.click(screen.getByRole('button', { name: 'حذف فایل انتخاب‌شده' }));

    await waitFor(() => expect(screen.queryByText(/فایل انتخاب‌شده:/)).toBeNull());
    expect(screen.queryByRole('button', { name: 'حذف فایل انتخاب‌شده' })).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(
      true,
    );
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'انتخاب فایل اکسل یا CSV' }),
    );
    expect(excel.importFromExcel).not.toHaveBeenCalled();
    expect(modal.close).not.toHaveBeenCalled();
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });

  it.each([25, 100])(
    'locks file removal at %s percent during reading or processing',
    async (percent) => {
      const { excel, modal } = await setup();
      const pending = deferred<ExcelImportResult<Row>>();
      excel.importFromExcel.mockReturnValue(pending.promise);
      importFile();
      excel.importFromExcel.mock.calls[0][3]?.(percent);

      const remove = screen.getByRole<HTMLButtonElement>('button', { name: 'حذف فایل انتخاب‌شده' });
      await waitFor(() => expect(remove.disabled).toBe(true));
      fireEvent.click(remove);

      expect(screen.getByText(/فایل انتخاب‌شده:/).textContent).toContain('اطلاعات.csv');
      pending.resolve(buildImportResult());
      fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
      await waitFor(() => expect(modal.close).toHaveBeenCalled());
    },
  );

  it('clears validation feedback on removal and can reselect the same file for a fresh import', async () => {
    const { excel, modal } = await setup();
    const first = deferred<ExcelImportResult<Row>>();
    const next = deferred<ExcelImportResult<Row>>();
    const file = buildFile();
    excel.importFromExcel.mockReturnValueOnce(first.promise).mockReturnValueOnce(next.promise);
    importFile(file);
    excel.importFromExcel.mock.calls[0][3]?.(100);
    first.resolve(buildImportResult({ errors: [buildRowError()] }));
    await screen.findByRole('alert');
    expect(screen.getByRole('list', { name: 'خطاهای ردیف‌ها' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'حذف فایل انتخاب‌شده' }));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(screen.queryByRole('list', { name: 'خطاهای ردیف‌ها' })).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'انتخاب فایل اکسل یا CSV' }).hasAttribute('aria-invalid'),
    ).toBe(false);
    importFile(file);

    expect((await screen.findByRole('progressbar')).hasAttribute('aria-valuenow')).toBe(false);
    expect(excel.importFromExcel).toHaveBeenCalledTimes(2);
    next.resolve(buildImportResult());
    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    await waitFor(() =>
      expect(modal.close).toHaveBeenCalledWith({ action: 'import', result: buildImportResult() }),
    );
  });

  it('resets progress on failure and starts a retry without stale percentages', async () => {
    const { excel, modal, errors } = await setup();
    const first = deferred<ExcelImportResult<Row>>();
    const retry = deferred<ExcelImportResult<Row>>();
    excel.importFromExcel.mockReturnValueOnce(first.promise).mockReturnValueOnce(retry.promise);
    importFile();
    excel.importFromExcel.mock.calls[0][3]?.(75);
    expect((await screen.findByRole('progressbar')).getAttribute('aria-valuenow')).toBe('75');

    first.reject(new Error('Read interrupted'));
    await screen.findByRole('alert');
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(errors.handleError).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    expect((await screen.findByRole('progressbar')).hasAttribute('aria-valuenow')).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
    retry.resolve(buildImportResult());
    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    await waitFor(() => expect(modal.close).toHaveBeenCalled());
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });

  it('keeps invalid imports open and displays missing headers', async () => {
    const { excel, modal } = await setup();
    excel.importFromExcel.mockResolvedValue(buildImportResult({ missingColumns: ['نام'] }));

    fireEvent.change(screen.getByLabelText('فایل اکسل یا CSV'), {
      target: { files: [buildFile()] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    expect(await screen.findByText('ستون‌های زیر در فایل پیدا نشد: نام')).toBeTruthy();
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('shows Persian feedback instead of exposing raw callback errors or returning partial rows', async () => {
    const { excel, modal } = await setup();
    excel.importFromExcel.mockResolvedValue(
      buildImportResult({
        errors: [buildRowError({ message: 'Unexpected callback failure: private value' })],
        totalRows: 2,
      }),
    );

    fireEvent.change(screen.getByLabelText('فایل اکسل یا CSV'), {
      target: { files: [buildFile()] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('مقدار این سلول معتبر نیست.');
    expect(alert.textContent).not.toContain('private value');
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('requires a new file selection after changing operations', async () => {
    await setup();
    fireEvent.change(screen.getByLabelText('فایل اکسل یا CSV'), {
      target: { files: [buildFile()] },
    });

    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(screen.getByRole('radio', { name: 'ورود اطلاعات' }));

    await waitFor(() =>
      expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(
        true,
      ),
    );
    expect(screen.queryByText(/فایل انتخاب‌شده:/)).toBeNull();
  });

  it('disables importing until a file is selected', async () => {
    await setup();

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(
      true,
    );
  });

  it('disables both actions when no columns are configured', async () => {
    const { excel } = await setup(buildModalData({ columns: [] }));
    selectFile();

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(
      true,
    );
    expect(screen.getByRole('alert').textContent).toContain('ستون‌های فایل تعریف نشده‌اند');
    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'دریافت خروجی' }).disabled).toBe(
      true,
    );
    expect(excel.importFromExcel).not.toHaveBeenCalled();
    expect(excel.exportToExcel).not.toHaveBeenCalled();
  });

  it('disables exporting when rows are absent', async () => {
    const { excel } = await setup(buildModalData({ rows: undefined }));

    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'دریافت خروجی' }).disabled).toBe(
      true,
    );
    expect(excel.exportToExcel).not.toHaveBeenCalled();
  });

  it.each(['اطلاعات.XLSX', 'اطلاعات.xls', 'اطلاعات.csv'])(
    'accepts %s without relying on browser MIME types',
    async (name) => {
      await setup();

      selectFile(buildFile(name));

      expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(
        false,
      );
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );

  it('rejects oversized files before calling the service', async () => {
    const { excel, modal } = await setup(buildModalData({ importOptions: { maxFileSizeMb: 1 } }));

    selectFile(buildFile('large.csv', new ArrayBuffer(1024 * 1024 + 1)));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'حجم فایل نباید بیشتر از 1 مگابایت باشد.',
    );
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(
      true,
    );
    expect(excel.importFromExcel).not.toHaveBeenCalled();
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('accepts a file exactly at the configured size limit and clears selection errors', async () => {
    const file = buildFile();
    await setup(buildModalData({ importOptions: { maxFileSizeMb: file.size / 1024 / 1024 } }));
    selectFile(buildFile('invalid.pdf'));

    selectFile(file);

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(
      false,
    );
  });

  it('forwards all import options with the exact file and columns', async () => {
    const data = buildModalData({
      importOptions: { sheetName: 'اطلاعات', maxRows: 50, maxFileSizeMb: 2 },
    });
    const { excel, modal } = await setup(data);
    const file = buildFile();
    excel.importFromExcel.mockResolvedValue(buildImportResult());

    importFile(file);

    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    await waitFor(() => expect(modal.close).toHaveBeenCalled());
    expect(excel.importFromExcel).toHaveBeenCalledWith(
      file,
      data.columns,
      data.importOptions,
      expect.any(Function),
    );
  });

  it('forwards export options and permits overriding the RTL default', async () => {
    const data = buildModalData({
      exportOptions: {
        fileName: 'خروجی',
        sheetName: 'داده',
        rtl: false,
        includeRowNumber: true,
        rowNumberHeader: 'ردیف',
      },
    });
    const { excel, modal } = await setup(data);

    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));

    await waitFor(() => expect(modal.close).toHaveBeenCalledWith({ action: 'export' }));
    expect(excel.exportToExcel).toHaveBeenCalledWith(data.rows, data.columns, data.exportOptions);
  });

  it('keeps empty imports open instead of returning an empty result', async () => {
    const { excel, modal } = await setup();
    excel.importFromExcel.mockResolvedValue(buildImportResult({ data: [], totalRows: 0 }));

    importFile();

    expect((await screen.findByRole('alert')).textContent).toContain(
      'فایل انتخاب‌شده هیچ ردیف اطلاعاتی ندارد.',
    );
    expect(modal.close).not.toHaveBeenCalled();
  });

  it.each([
    ['Required value is missing', 'وارد کردن مقدار الزامی است.'],
    ['"private" is not a valid number', 'مقدار باید یک عدد معتبر باشد.'],
    ['"private" is not a valid yes/no value', 'مقدار باید بله یا خیر باشد.'],
    ['"private" is not a valid date', 'تاریخ واردشده معتبر نیست.'],
  ])('translates the service validation message %s', async (message, translated) => {
    const { excel, modal } = await setup();
    excel.importFromExcel.mockResolvedValue(
      buildImportResult({ errors: [buildRowError({ message })] }),
    );

    importFile();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(`ردیف 3، ستون نام: ${translated}`);
    expect(alert.textContent).not.toContain('private');
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('limits long error lists to twenty rows with a count', async () => {
    const { excel } = await setup();
    excel.importFromExcel.mockResolvedValue(buildImportResult({ errors: buildRowErrors(21) }));

    importFile();

    expect((await screen.findAllByRole('listitem')).length).toBe(20);
    expect(screen.getByText('۲۰ خطای اول از 21 خطا نمایش داده شده است.')).toBeTruthy();
  });

  it('blocks duplicate submits and cancellation while importing and restores the caller close settings on failure', async () => {
    const closeConfig = { nzClosable: false, nzMaskClosable: true, nzKeyboard: false };
    const { excel, modal } = await setup(buildModalData(), closeConfig);
    const pending = deferred<ExcelImportResult<Row>>();
    excel.importFromExcel.mockReturnValue(pending.promise);
    importFile();

    expect((await screen.findByRole('status')).textContent).toContain(
      'در حال خواندن فایل در مرورگر',
    );
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'انصراف' }).disabled).toBe(true);
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'انتخاب فایل اکسل یا CSV' }).disabled,
    ).toBe(true);
    expect(modal.getConfig()).toMatchObject({
      nzClosable: false,
      nzMaskClosable: false,
      nzKeyboard: false,
    });
    fireEvent.submit(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).form!);
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
    expect(excel.importFromExcel).toHaveBeenCalledTimes(1);
    expect(modal.close).not.toHaveBeenCalled();

    pending.reject(new Error('Cannot read workbook'));

    await screen.findByRole('alert');
    expect(modal.getConfig()).toMatchObject(closeConfig);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'انصراف' }).disabled).toBe(false);
  });

  it('reports import failures, shows Persian feedback, and retries the same selected file', async () => {
    const { excel, modal, errors } = await setup();
    const failure = new Error('Sheet not found in the file');
    excel.importFromExcel.mockRejectedValueOnce(failure).mockResolvedValueOnce(buildImportResult());
    importFile();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('خواندن فایل انجام نشد.');
    expect(alert.textContent).not.toContain(failure.message);
    expect(errors.handleError).toHaveBeenCalledOnce();
    expect(modal.close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    await waitFor(() =>
      expect(modal.close).toHaveBeenCalledWith({ action: 'import', result: buildImportResult() }),
    );
    expect(excel.importFromExcel).toHaveBeenCalledTimes(2);
  });

  it('reports operation context without logging workbook contents from thrown callback errors', async () => {
    const { excel, errors } = await setup();
    excel.importFromExcel.mockRejectedValue(new Error('private workbook contents'));

    importFile();

    await screen.findByRole('alert');
    expect(errors.handleError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'ImportExport: import failed' }),
    );
  });

  it('reports export failures and allows retrying without closing', async () => {
    const { excel, modal, errors } = await setup();
    excel.exportToExcel
      .mockRejectedValueOnce(new Error('Download failed'))
      .mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'دریافت خروجی انجام نشد. دوباره تلاش کنید.',
    );
    expect(errors.handleError).toHaveBeenCalledOnce();
    expect(modal.close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));

    await waitFor(() => expect(modal.close).toHaveBeenCalledWith({ action: 'export' }));
  });

  it('does not start a second download during the successful close transition', async () => {
    const { excel, modal } = await setup();
    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));
    await waitFor(() => expect(modal.close).toHaveBeenCalledWith({ action: 'export' }));

    fireEvent.submit(screen.getByRole<HTMLButtonElement>('button', { name: 'دریافت خروجی' }).form!);

    expect(excel.exportToExcel).toHaveBeenCalledTimes(1);
  });

  it('cancels without returning any import or export result', async () => {
    const { modal, excel } = await setup();

    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));

    expect(modal.close).toHaveBeenCalledWith();
    expect(excel.importFromExcel).not.toHaveBeenCalled();
    expect(excel.exportToExcel).not.toHaveBeenCalled();
  });
});

function selectFile(file = buildFile()): void {
  fireEvent.change(screen.getByLabelText('فایل اکسل یا CSV'), { target: { files: [file] } });
}

function importFile(file = buildFile()): void {
  selectFile(file);
  fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));
}
