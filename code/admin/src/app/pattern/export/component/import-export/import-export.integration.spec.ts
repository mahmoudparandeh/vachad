import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { provideNzNoAnimation } from 'ng-zorro-antd/core/animation';
import { fa_IR, provideNzI18n } from 'ng-zorro-antd/i18n';
import { ModalOptions, NzModalService } from 'ng-zorro-antd/modal';
import { firstValueFrom } from 'rxjs';
import { ImportExportData, ImportExportResult } from '../../model/import-export.model';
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
  deferred,
  Row,
} from './import-export.test-data';

@Component({ template: '' })
class ModalTestHost {}

async function openModal(
  options: ModalOptions<ImportExport<Row>, ImportExportData<Row>, ImportExportResult<Row>> = {},
) {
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
  const { fixture } = await render(ModalTestHost, {
    providers: [
      NzModalService,
      provideNzNoAnimation(),
      provideNzI18n(fa_IR),
      { provide: ExcelService, useValue: excel },
      { provide: ErrorHandler, useValue: errors },
    ],
  });
  const ref = TestBed.inject(NzModalService).create<
    ImportExport<Row>,
    ImportExportData<Row>,
    ImportExportResult<Row>
  >({
    nzContent: ImportExport,
    nzTitle: 'ورود و خروج اطلاعات',
    nzDirection: 'rtl',
    nzNoAnimation: true,
    nzData: buildModalData(),
    ...options,
  });
  await fixture.whenStable();
  return { ref, excel, errors, fixture };
}

describe('ImportExport with NzModalService', () => {
  it('names the real modal accessibly and supplies only its own Persian footer', async () => {
    await openModal();

    const dialog = screen.getByRole('dialog', { name: 'ورود و خروج اطلاعات' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('radio', { name: 'ورود اطلاعات' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'انصراف' }).length).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
  });

  it('returns typed imported rows through afterClose from nzData supplied columns', async () => {
    const data = buildModalData({ importOptions: { maxRows: 12 } });
    const { ref, excel } = await openModal({ nzData: data });
    const closed = firstValueFrom(ref.afterClose);
    const result = buildImportResult();
    const file = buildFile();
    excel.importFromExcel.mockResolvedValue(result);

    fireEvent.change(screen.getByLabelText('فایل اکسل یا CSV'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    expectTypeOf(closed).toEqualTypeOf<Promise<ImportExportResult<Row> | undefined>>();
    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    expect(await closed).toEqual({ action: 'import', result });
    expect(excel.importFromExcel).toHaveBeenCalledWith(
      file,
      data.columns,
      data.importOptions,
      expect.any(Function),
    );
  });

  it('returns the export discriminator through afterClose after delegating the download', async () => {
    const { ref, excel } = await openModal();
    const closed = firstValueFrom(ref.afterClose);

    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));

    expect(await closed).toEqual({ action: 'export' });
    expect(excel.exportToExcel).toHaveBeenCalledOnce();
  });

  it('returns undefined on footer cancellation', async () => {
    const { ref } = await openModal();
    const closed = firstValueFrom(ref.afterClose);

    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));

    expect(await closed).toBeUndefined();
  });

  it('returns undefined on Escape cancellation', async () => {
    const { ref } = await openModal();
    const closed = firstValueFrom(ref.afterClose);

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape', keyCode: 27 });

    expect(await closed).toBeUndefined();
  });

  it('returns undefined on close-icon cancellation', async () => {
    const { ref } = await openModal();
    const closed = firstValueFrom(ref.afterClose);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(await closed).toBeUndefined();
  });

  it('returns undefined on backdrop cancellation', async () => {
    const { ref } = await openModal();
    const closed = firstValueFrom(ref.afterClose);

    fireEvent.click(screen.getByRole('dialog'));

    expect(await closed).toBeUndefined();
  });

  it.each([true, false])(
    'blocks import dismissal while pending and restores original close flags (%s) after failure',
    async (initial) => {
      const { ref, excel, fixture } = await openModal({
        nzClosable: initial,
        nzKeyboard: initial,
        nzMaskClosable: initial,
      });
      const pending = deferred<ExcelImportResult<Row>>();
      excel.importFromExcel.mockReturnValue(pending.promise);
      fireEvent.change(screen.getByLabelText('فایل اکسل یا CSV'), {
        target: { files: [buildFile()] },
      });
      fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));
      const dialog = await screen.findByRole('dialog');

      excel.importFromExcel.mock.calls[0][3]?.(25);
      const progress = await screen.findByRole('progressbar', { name: 'خواندن فایل در مرورگر' });
      expect(progress.getAttribute('aria-valuenow')).toBe('25');
      fireEvent.keyDown(dialog, { key: 'Escape', keyCode: 27 });
      fireEvent.click(dialog);
      await fixture.whenStable();
      expect(screen.getByRole('dialog')).toBeTruthy();

      excel.importFromExcel.mock.calls[0][3]?.(100);
      await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
      expect(screen.getByRole('status').textContent).toContain(
        'در حال بررسی ساختار و ردیف‌های فایل',
      );

      fireEvent.keyDown(dialog, { key: 'Escape', keyCode: 27 });
      fireEvent.click(dialog);
      fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
      fireEvent.submit(
        screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).form!,
      );
      await fixture.whenStable();

      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
      expect(excel.importFromExcel).toHaveBeenCalledTimes(1);
      pending.reject(new Error('Cannot read file'));

      await screen.findByRole('alert');
      expect(ref.getConfig()).toMatchObject({
        nzClosable: initial,
        nzKeyboard: initial,
        nzMaskClosable: initial,
      });
      fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    },
  );

  it('blocks dismissal and duplicate export downloads while pending, then permits a retry', async () => {
    const { ref, excel, errors, fixture } = await openModal();
    const closed = firstValueFrom(ref.afterClose);
    const pending = deferred<void>();
    excel.exportToExcel.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape', keyCode: 27 });
    fireEvent.click(dialog);
    fireEvent.submit(screen.getByRole<HTMLButtonElement>('button', { name: 'دریافت خروجی' }).form!);
    await fixture.whenStable();

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    expect(excel.exportToExcel).toHaveBeenCalledTimes(1);
    pending.reject(new Error('Download failed'));
    await screen.findByRole('alert');
    expect(errors.handleError).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));

    expect(await closed).toEqual({ action: 'export' });
    expect(excel.exportToExcel).toHaveBeenCalledTimes(2);
  });
});
