import { Component, computed, input, output } from '@angular/core';
import { SelectionToggleEvent } from '../../../../../core/model/action';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { CompanyActionEvent, CompanyColumnView, CompanyView } from '../../../model/company.model';
import { CompanyCard } from '../company-card/company-card';

@Component({
  imports: [IconComponent, CompanyCard],
  selector: 'app-company-column',
  templateUrl: './company-column.html',
})
export class CompanyColumn {
  readonly selectedIds = input<ReadonlySet<string | number>>(new Set());
  readonly column = input.required<CompanyColumnView>();
  readonly actionSelected = output<CompanyActionEvent>();
  readonly selectionToggle = output<SelectionToggleEvent<CompanyView>>();

  protected readonly count = computed(() => this.column().total ?? this.column().companies.length);
}
