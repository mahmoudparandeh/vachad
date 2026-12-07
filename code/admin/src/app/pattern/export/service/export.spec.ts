import { ExcelColumn, ExcelImportOptions, ExcelImportResult, ExcelService } from './export';
import { utils, write } from 'xlsx';
import {
  buildFile,
  buildModalData,
  buildRow,
  Row,
} from '../component/import-export/import-export.test-data';

describe('ExcelService local import progress', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reports actual file-read progress through completion before parsing the workbook', async () => {
    const service = new ExcelService();
    const progress = vi.fn<(percent: number) => void>();
    const data = buildModalData();
    const importWithProgress: (
      file: File,
      columns: ExcelColumn<Row>[],
      options: ExcelImportOptions | undefined,
      onReadProgress: (percent: number) => void,
    ) => Promise<ExcelImportResult<Row>> = service.importFromExcel.bind(service);

    const result = await importWithProgress(
      buildSpreadsheetFile(),
      data.columns,
      undefined,
      progress,
    );

    expect(result.data).toEqual([buildRow()]);
    expect(progress).toHaveBeenCalled();
    const reportedPercentages = progress.mock.calls.map(([percent]) => percent);
    expect(reportedPercentages.at(-1)).toBe(100);
    expect(reportedPercentages.every((percent) => percent >= 0 && percent <= 100)).toBe(true);
  });

  it('forwards byte-based percentages without reading the file twice', async () => {
    const file = buildSpreadsheetFile();
    const buffer = await file.arrayBuffer();
    const arrayBuffer = vi.spyOn(file, 'arrayBuffer');
    const reader = controlFileReader();
    const progress = vi.fn<(percent: number) => void>();
    const promise = new ExcelService().importFromExcel(
      file,
      buildModalData().columns,
      {},
      progress,
    );

    reader.progress(25, 100);
    reader.progress(75, 100);
    reader.progress(100, 100);
    reader.complete(buffer);
    const result = await promise;

    expect(progress.mock.calls.map(([percent]) => percent)).toEqual([25, 75, 100, 100]);
    expect(result.data).toEqual([buildRow()]);
    expect(arrayBuffer).not.toHaveBeenCalled();
    expect(reader.read).toHaveBeenCalledTimes(1);
  });

  it('lets the processing indicator render before synchronous workbook parsing', async () => {
    const file = buildSpreadsheetFile();
    const buffer = await file.arrayBuffer();
    const reader = controlFileReader();
    const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    const processed = vi.fn();
    const promise = new ExcelService()
      .importFromExcel(file, buildModalData().columns, {}, vi.fn())
      .then(processed);

    reader.complete(buffer);
    await vi.waitFor(() => expect(frame).toHaveBeenCalled());

    expect(processed).not.toHaveBeenCalled();
    frame.mock.calls[0][0](0);
    await promise;
    expect(processed).toHaveBeenCalled();
  });

  it('reports completion without inventing percentages when byte counts are unavailable', async () => {
    const file = buildSpreadsheetFile();
    const buffer = await file.arrayBuffer();
    const reader = controlFileReader();
    const progress = vi.fn<(percent: number) => void>();
    const promise = new ExcelService().importFromExcel(
      file,
      buildModalData().columns,
      {},
      progress,
    );

    reader.progress(25, 100, false);
    reader.progress(0, 0);
    expect(progress).not.toHaveBeenCalled();
    reader.complete(buffer);

    expect((await promise).data).toEqual([buildRow()]);
    expect(progress.mock.calls).toEqual([[100]]);
  });

  it.each(['fail', 'abort'] as const)(
    'rejects a local reader %s without claiming completion',
    async (event) => {
      const reader = controlFileReader();
      const progress = vi.fn<(percent: number) => void>();
      const promise = new ExcelService().importFromExcel(
        buildSpreadsheetFile(),
        buildModalData().columns,
        {},
        progress,
      );

      reader.progress(25, 100);
      reader[event]();

      await expect(promise).rejects.toThrow();
      expect(progress.mock.calls).toEqual([[25]]);
    },
  );

  it.each([
    () => buildFile('data.pdf'),
    () => buildFile('large.csv', new ArrayBuffer(1024 * 1024 + 1)),
  ])('validates files before reading any bytes', async (buildInvalidFile) => {
    const reader = controlFileReader();
    const progress = vi.fn<(percent: number) => void>();

    await expect(
      new ExcelService().importFromExcel(
        buildInvalidFile(),
        buildModalData().columns,
        { maxFileSizeMb: 1 },
        progress,
      ),
    ).rejects.toThrow();

    expect(reader.read).not.toHaveBeenCalled();
    expect(progress).not.toHaveBeenCalled();
  });

  it('preserves the arrayBuffer path and result for callers without a progress callback', async () => {
    const file = buildSpreadsheetFile();
    const arrayBuffer = vi.spyOn(file, 'arrayBuffer');
    const reader = controlFileReader();

    const result = await new ExcelService().importFromExcel(file, buildModalData().columns);

    expect(result.data).toEqual([buildRow()]);
    expect(arrayBuffer).toHaveBeenCalledOnce();
    expect(reader.read).not.toHaveBeenCalled();
  });
});

function buildSpreadsheetFile(): File {
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, utils.aoa_to_sheet([['نام'], ['نمونه']]), 'Sheet1');
  const buffer = write(workbook, { type: 'array', bookType: 'xlsx' });
  const file = new File([buffer], 'data.xlsx');
  Object.defineProperty(file, 'arrayBuffer', { configurable: true, value: async () => buffer });
  return file;
}

function controlFileReader() {
  let current!: FileReader;
  const read = vi.spyOn(FileReader.prototype, 'readAsArrayBuffer').mockImplementation(function (
    this: FileReader,
  ) {
    current = this;
  });
  return {
    read,
    progress: (loaded: number, total: number, lengthComputable = true) =>
      current.dispatchEvent(new ProgressEvent('progress', { loaded, total, lengthComputable })),
    complete: (buffer: ArrayBuffer) => {
      Object.defineProperty(current, 'result', { value: buffer });
      current.dispatchEvent(new ProgressEvent('load'));
    },
    fail: () => current.dispatchEvent(new ProgressEvent('error')),
    abort: () => current.dispatchEvent(new ProgressEvent('abort')),
  };
}
