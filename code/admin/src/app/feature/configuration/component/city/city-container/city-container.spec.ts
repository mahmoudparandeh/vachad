import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/angular';
import { provideNzNoAnimation } from 'ng-zorro-antd/core/animation';
import { provideNzDateFnsAdapter } from 'ng-zorro-antd/core/time';
import { NzDrawerService } from 'ng-zorro-antd/drawer';
import { fa_IR, provideNzI18n } from 'ng-zorro-antd/i18n';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ExcelService } from '../../../../../pattern/export/service/export';
import { buildCityFields, buildCityFile, buildCityFileForRow, buildCityImportResult, buildCityPage } from '../testing/city.test-data';
import { CityContainer } from './city-container';
import { buildEnvelope, buildReference, buildReferencePage } from '../../../../../core/testing/reference.factory';

async function renderPendingCities() {
  const excel = {
    exportToExcel: vi.fn<ExcelService['exportToExcel']>().mockResolvedValue(undefined),
    importFromExcel: vi.fn<ExcelService['importFromExcel']>(),
  };
  const result = await render(CityContainer, {
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNzNoAnimation(),
      provideNzDateFnsAdapter(),
      provideNzI18n(fa_IR),
      NzModalService,
      NzDrawerService,
      { provide: ExcelService, useValue: excel },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const request = await waitFor(() => http.expectOne((request) => request.url.endsWith('/cities')));
  return { ...result, http, excel, request };
}

async function renderCities() {
  const result = await renderPendingCities();
  const { http, request } = result;
  const city = buildReference({ name: 'شیراز' });
  request.flush(buildEnvelope(buildReferencePage([city])));
  const parents = http.match(request => request.url.endsWith('/cities/all'));
  expect(parents).toHaveLength(2);
  parents.forEach(request => request.flush(buildEnvelope({ items: [city] })));
  await result.fixture.whenStable();
  http.match((request) => request.url.includes('/assets/icons/')).filter(request => !request.cancelled).forEach((request) => {
    request.flush('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  });
  return result;
}

async function importCityFile(file = buildCityFile()) {
  fireEvent.click(screen.getByRole('button', { name: 'درون ریزی / برون ریزی' }));
  fireEvent.change(await screen.findByLabelText('فایل اکسل یا CSV'), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));
  fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
}

describe('CityContainer city files', () => {
  it('opens the existing import/export dialog from the real city toolbar', async () => {
    const { http } = await renderCities();

    fireEvent.click(screen.getByRole('button', { name: 'درون ریزی / برون ریزی' }));

    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'ورود اطلاعات' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
    http.verify();
  });

  it('exports the loaded city fields without fetching more cities or changing the live list', async () => {
    const { http, excel } = await renderCities();

    fireEvent.click(screen.getByRole('button', { name: 'درون ریزی / برون ریزی' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'خروجی اکسل' }));
    fireEvent.click(screen.getByRole('button', { name: 'دریافت خروجی' }));

    await waitFor(() => expect(excel.exportToExcel).toHaveBeenCalledOnce());
    expect(excel.exportToExcel).toHaveBeenCalledWith(
      [expect.objectContaining(buildCityFields())],
      expect.arrayContaining([
        expect.objectContaining({ key: 'name', header: 'نام' }),
        expect.objectContaining({ key: 'status', header: 'وضعیت', type: 'string' }),
        expect.objectContaining({ key: 'parentId', header: 'والد', type: 'string', importAliases: ['شناسه والد'] }),
      ]),
      { fileName: expect.stringContaining('شهرها'), sheetName: 'شهرها', rtl: true, includeRowNumber: false },
    );
    expect(screen.getByRole('cell', { name: 'شیراز' })).toBeTruthy();
    http.verify();
  });

  it('shows imported city objects only in a separate unsaved preview without any HTTP request or list refresh', async () => {
    const { http, excel } = await renderCities();
    excel.importFromExcel.mockResolvedValue(buildCityImportResult());

    fireEvent.click(screen.getByRole('button', { name: 'درون ریزی / برون ریزی' }));
    fireEvent.change(await screen.findByLabelText('فایل اکسل یا CSV'), {
      target: { files: [buildCityFile()] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    fireEvent.click(await screen.findByRole('button', { name: 'درون ریزی' }));
    const preview = await screen.findByRole('region', { name: 'پیش‌نمایش شهرهای واردشده' });
    expect(within(preview).getByText(/ذخیره نشده/)).toBeTruthy();
    expect(within(preview).getByRole('cell', { name: 'بوشهر' })).toBeTruthy();
    expect(within(preview).getByRole('cell', { name: 'غیر فعال (۲)' })).toBeTruthy();
    expect(within(preview).getByRole('cell', { name: '22' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'شیراز' })).toBeTruthy();
    http.verify();
  });

  it('allows only one city file dialog at a time and can reopen after cancellation', async () => {
    const { http } = await renderCities();
    const button = screen.getByRole('button', { name: 'درون ریزی / برون ریزی' });

    fireEvent.click(button);
    fireEvent.click(button);

    expect((await screen.findAllByRole('dialog')).length).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(button);
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'ورود اطلاعات' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
    http.verify();
  });

  it('dismisses an unsaved preview without changing server-backed city rows', async () => {
    const { http, excel } = await renderCities();
    excel.importFromExcel.mockResolvedValue(buildCityImportResult());
    await importCityFile();
    await screen.findByRole('region', { name: 'پیش‌نمایش شهرهای واردشده' });

    fireEvent.click(screen.getByRole('button', { name: 'بستن پیش‌نمایش' }));

    await waitFor(() => expect(screen.queryByRole('region', { name: 'پیش‌نمایش شهرهای واردشده' })).toBeNull());
    expect(screen.getByRole('cell', { name: 'شیراز' })).toBeTruthy();
    expect(screen.queryByRole('cell', { name: 'بوشهر' })).toBeNull();
    http.verify();
  });

  it('explains preview-only import, current-page export and the numeric city fields in Persian', async () => {
    const { http } = await renderCities();
    fireEvent.click(screen.getByRole('button', { name: 'درون ریزی / برون ریزی' }));

    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText(/خروجی فقط شامل صفحهٔ جاری با فیلترهای فعلی است/)).toBeTruthy();
    expect(dialog.getByText(/ورود فقط پیش‌نمایش است و ذخیره نمی‌شود/)).toBeTruthy();
    expect(dialog.getByText(/۱: فعال، ۲: غیر فعال، ۳: حذف شده/)).toBeTruthy();
    expect(dialog.getByText(/والد:.*خالی/)).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: 'انصراف' }));
    http.verify();
  });

  it('does not snapshot stale city rows while the existing page request is loading', async () => {
    const { request, http, fixture } = await renderPendingCities();
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'درون ریزی / برون ریزی' });

    expect(button.disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toContain('در حال دریافت شهرها');
    fireEvent.click(button);
    expect(screen.queryByRole('dialog')).toBeNull();
    request.flush(buildEnvelope(buildReferencePage([])));
    const parents = http.match(request => request.url.endsWith('/cities/all'));
    expect(parents).toHaveLength(2);
    parents.forEach(request => request.flush(buildEnvelope({ items: [] })));
    await fixture.whenStable();
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    fireEvent.click(await screen.findByRole('radio', { name: 'خروجی اکسل' }));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'دریافت خروجی' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
    http.match((request) => request.url.includes('/assets/icons/')).forEach((request) => {
      request.flush('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    });
    http.verify();
  });

  it('closes its city dialog when leaving the city container', async () => {
    const { fixture, http } = await renderCities();
    fireEvent.click(screen.getByRole('button', { name: 'درون ریزی / برون ریزی' }));
    await screen.findByRole('dialog');

    fixture.destroy();

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    http.verify();
  });

  it('keeps the last valid preview when a later import has row validation errors', async () => {
    const { http, excel } = await renderCities();
    excel.importFromExcel
      .mockResolvedValueOnce(buildCityImportResult())
      .mockResolvedValueOnce({
        ...buildCityImportResult(),
        data: [],
        errors: [{ row: 2, column: 'وضعیت', message: 'وضعیت باید ۱، ۲ یا ۳ باشد.' }],
      });
    await importCityFile();
    await screen.findByRole('region', { name: 'پیش‌نمایش شهرهای واردشده' });

    fireEvent.click(screen.getByRole('button', { name: 'درون ریزی / برون ریزی' }));
    fireEvent.change(await screen.findByLabelText('فایل اکسل یا CSV'), { target: { files: [buildCityFileForRow({ status: 8 })] } });
    fireEvent.click(screen.getByRole('button', { name: 'ورود اطلاعات' }));

    expect((await screen.findByRole('alert')).textContent).toContain('فایل دارای خطا است');
    expect(within(screen.getByRole('region', { name: 'پیش‌نمایش شهرهای واردشده' })).getByRole('cell', { name: 'بوشهر' })).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(excel.importFromExcel).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }));
    http.verify();
  });

  it('replaces the prior local preview with the next successful import', async () => {
    const { http, excel } = await renderCities();
    excel.importFromExcel
      .mockResolvedValueOnce(buildCityImportResult())
      .mockResolvedValueOnce(buildCityImportResult([
        buildCityFields({ name: 'تبریز', status: 1, parentId: null }),
      ]));
    await importCityFile();
    await screen.findByRole('region', { name: 'پیش‌نمایش شهرهای واردشده' });

    await importCityFile(buildCityFileForRow({ name: 'تبریز', status: 1, parentId: null }));

    const preview = await screen.findByRole('region', { name: 'پیش‌نمایش شهرهای واردشده' });
    expect(within(preview).getByRole('cell', { name: 'تبریز' })).toBeTruthy();
    expect(within(preview).queryByRole('cell', { name: 'بوشهر' })).toBeNull();
    expect(screen.getByRole('cell', { name: 'شیراز' })).toBeTruthy();
    expect(excel.importFromExcel).toHaveBeenCalledTimes(2);
    http.verify();
  });
});
