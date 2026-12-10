import { Workbook } from 'exceljs';

export async function exportWorkbook(
  title: string,
  columns: readonly string[],
  rows: readonly (readonly string[])[],
): Promise<void> {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('گزارش');
  sheet.views = [{ rightToLeft: true }];
  sheet.addRow([...columns]);
  for (const row of rows) sheet.addRow([...row]);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((column) => {
    column.width = 24;
  });
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer);
  downloadBlob(
    new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    title + '.xlsx',
  );
}
export async function previewWorkbook(file: File): Promise<readonly (readonly string[])[]> {
  if (file.size > 5 * 1024 * 1024) throw new Error('EXCEL_TOO_LARGE');
  const workbook = new Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];
  return Array.from({ length: Math.min(sheet.rowCount, 101) }, (_, index) =>
    Array.from(
      { length: Math.min(sheet.columnCount, 30) },
      (_, column) => sheet.getRow(index + 1).getCell(column + 1).text,
    ),
  );
}
export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
