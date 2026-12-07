import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSpaceModule } from 'ng-zorro-antd/space';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-search-input',
  standalone: true,
  imports: [FormsModule, NzInputModule, NzSpaceModule, IconComponent, NzButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search-input.html',
  styleUrl: './search-input.css',
})
export class SearchInputComponent {
  readonly placeholder = input('Search');
  readonly size = input<'large' | 'default' | 'small'>('large');
  readonly allowClear = input(true);
  readonly loading = input(false);
  readonly fluid = input(false);

  /** two-way: <app-search-input [(value)]="searchRef" /> */
  readonly value = model('');

  /** emits the trimmed term on icon click, Enter, or clear */
  readonly search = output<string>();

  onSearch(term: string): void {
    this.search.emit(term.trim());
  }
}
