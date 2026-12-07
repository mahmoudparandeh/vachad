import { Component, computed, input, output, signal } from '@angular/core';
import { SelectionToggleEvent } from '../../../../../core/model/action';
import { CompanyActionEvent, CompanyColumnDto, CompanyDto } from '../../../model/company.model';
import { CompanyColumn } from '../company-column/company-column';

@Component({
  imports: [CompanyColumn],
  selector: 'app-company-board',
  templateUrl: './company-board.html',
})
export class CompanyBoard {
  readonly columns = input.required<CompanyColumnDto[]>();
  readonly actionSelected = output<CompanyActionEvent>();
  readonly selectionChange = output<CompanyDto[]>();

  protected readonly selectedIds = signal<ReadonlySet<string | number>>(new Set());

  protected readonly selectedCompanies = computed(() =>
    this.columns()
      .flatMap((column) => column.companies)
      .filter((company) => this.selectedIds().has(company.id)),
  );

  protected onToggle({ data, selected }: SelectionToggleEvent<CompanyDto>): void {
    const next = new Set(this.selectedIds());
    for (const { id } of data) {
      selected ? next.add(id) : next.delete(id);
    }
    this.selectedIds.set(next);
    this.selectionChange.emit(this.selectedCompanies());
  }

  clearAllSelected(): void {
    this.selectedIds.set(new Set());
  }
}
