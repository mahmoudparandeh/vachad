import { Component, computed, input, output } from '@angular/core';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTagModule } from 'ng-zorro-antd/tag';
export interface TableRow {
  id: string;
  cells: readonly { text: string; status?: boolean; direction?: 'ltr' | 'rtl' }[];
}
@Component({
  selector: 'vc-data-table',
  imports: [NzTableModule, NzButtonModule, NzTagModule],
  templateUrl: './data-table.html',
})
export class DataTable {
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly string[]>();
  readonly rows = input.required<readonly TableRow[]>();
  readonly data = computed(() => [...this.rows()]);
  readonly actions = input(true);
  readonly paginated = input(false);
  readonly total = input(0);
  readonly pageIndex = input(1);
  readonly pageSize = input(20);
  readonly selected = output<string>();
  readonly pageChanged = output<number>();
  readonly pageSizeChanged = output<number>();
}
