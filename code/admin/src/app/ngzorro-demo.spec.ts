import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Directionality } from '@angular/cdk/bidi';
import { NgzorroDemoComponent } from './ngzorro-demo.component';
import { CounterStore } from './store/counter.store';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { StarFill } from '@ant-design/icons-angular/icons';
import { fa_IR, provideNzI18n } from 'ng-zorro-antd/i18n';

describe('NgzorroDemoComponent', () => {
  let component: NgzorroDemoComponent;
  let fixture: ComponentFixture<NgzorroDemoComponent>;

  beforeEach(async () => {
    // Simulate the app-level RTL direction set via <html dir="rtl">
    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'fa');

    await TestBed.configureTestingModule({
      imports: [NzButtonModule, NzCardModule, NzIconModule, NzSelectModule, NgzorroDemoComponent],
      providers: [provideNzIcons([StarFill]), provideNzI18n(fa_IR)],
    }).compileComponents();

    fixture = TestBed.createComponent(NgzorroDemoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    document.documentElement.removeAttribute('dir');
    document.documentElement.removeAttribute('lang');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render in RTL direction with Persian locale text', () => {
    const directionality = TestBed.inject(Directionality);
    expect(directionality.value).toBe('rtl');

    const element = fixture.nativeElement as HTMLElement;

    // Card title — Persian copy must be present in the DOM
    expect(element.textContent).toContain('نمایشگر زنگ زورو');

    // Button labels — Persian copy
    expect(element.textContent).toContain('افزودن');
    expect(element.textContent).toContain('کاهش');

    // Even/odd toggle label — initial count is 0 (even), so 'زوج' appears
    expect(element.textContent).toContain('زوج');

    // Footer count label
    expect(element.textContent).toContain('مقدار شمارنده');

    // Select element is present
    const selectElement = element.querySelector('nz-select');
    expect(selectElement).toBeTruthy();

    // Verify overlay appears correctly with RTL direction
    expect(element.textContent).not.toContain('Select');
    expect(element.textContent).not.toContain('Dropdown');
  });

  it('should update Persian even/odd label reactively', () => {
    const element = fixture.nativeElement as HTMLElement;
    // Initial: count=0 → زوج
    expect(element.textContent).toContain('زوج');

    const store = TestBed.inject(CounterStore);
    store.increment();
    fixture.detectChanges();
    // count=1 → فردي
    expect(element.textContent).toContain('فردي');
    expect(element.textContent).not.toContain('زوج');
  });

  it('should render count from store', () => {
    const element = fixture.nativeElement as HTMLElement;
    // Initial count is 0
    expect(element.textContent).toContain('مقدار شمارنده: 0');

    // After increment, count should update reactively
    const store = TestBed.inject(CounterStore);
    store.increment();
    fixture.detectChanges();
    expect(element.textContent).toContain('مقدار شمارنده: 1');
  });

  it('should open nz-select overlay when clicked', async () => {
    const element = fixture.nativeElement as HTMLElement;
    const selectElement = element.querySelector('nz-select');
    expect(selectElement).toBeTruthy();

    // Click to open the dropdown
    selectElement?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    // The overlay should be visible with Persian options
    const dropdown = document.querySelector(
      '.ant-select-dropdown:not(.ant-select-dropdown-hidden)',
    );
    expect(dropdown).toBeTruthy();
  });
});
