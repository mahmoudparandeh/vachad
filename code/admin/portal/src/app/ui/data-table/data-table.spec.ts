import { TestBed } from '@angular/core/testing';
import { DataTable } from './data-table';
import { buildTableRow } from '../testing/factories';
describe('Server paginated table', () => {
  it('renders the supplied server page without a second client slice', async () => {
    const fixture = TestBed.createComponent(DataTable);
    fixture.componentRef.setInput('caption', 'شرکت‌ها');
    fixture.componentRef.setInput('columns', ['نام']);
    fixture.componentRef.setInput('rows', [buildTableRow()]);
    fixture.componentRef.setInput('pageIndex', 2);
    fixture.componentRef.setInput('pageSize', 20);
    fixture.componentRef.setInput('total', 42);
    fixture.componentRef.setInput('paginated', true);
    const selected: string[] = [];
    fixture.componentInstance.selected.subscribe((id) => selected.push(id));
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('tbody')?.textContent).toContain('21');
    expect(root.querySelector('tbody')?.textContent).toContain('شرکت آزمایشی');
    const detail = Array.from(root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('جزئیات'),
    )!;
    detail.click();
    expect(selected).toEqual(['record-21']);
  });
});
