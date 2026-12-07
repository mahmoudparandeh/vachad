import { AfterViewInit, Component, ElementRef, input, OnChanges, OnInit, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzInputDirective } from 'ng-zorro-antd/input';
import { NzWaveDirective } from 'ng-zorro-antd/core/wave';
import { NzIconDirective } from 'ng-zorro-antd/icon';

@Component({
  selector: 'app-search-filter',
  imports: [FormsModule, NzButtonComponent, NzInputDirective, NzWaveDirective, NzIconDirective],
  templateUrl: './search-filter.component.html',
})
export class SearchFilterComponent implements OnInit, OnChanges, AfterViewInit {
  searchInput = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');
  search = input<string>('');
  placeholder = input<string | undefined>();
  searchChanged = output<string>();
  resetSearch = output<void>();

  currentSearch = signal('');

  ngOnInit(): void {
    this.currentSearch.set(this.search());
  }

  private observer?: IntersectionObserver;

  ngAfterViewInit() {
    this.observer = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        setTimeout(() => {
          this.searchInput().nativeElement.focus()
        }, 150);
      }
    }, { threshold: 0.1 });

    this.observer.observe(this.searchInput().nativeElement);
  }

  ngOnChanges(): void {
    this.currentSearch.set(this.search());
    this.observer?.disconnect();
  }
}
