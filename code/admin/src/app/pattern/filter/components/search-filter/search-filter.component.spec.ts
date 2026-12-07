import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { SearchFilterComponent } from './search-filter.component';

const spyOn = vi.spyOn;
const tick = (milliseconds: number) => vi.advanceTimersByTime(milliseconds);
const flush = () => vi.runOnlyPendingTimers();
const fakeAsync = (test: () => void) => () => {
  vi.useFakeTimers();
  try { test(); } finally { vi.clearAllTimers(); vi.useRealTimers(); }
};

/** Minimal IntersectionObserver stand-in: the component only constructs it, observes
 * the input and disconnects on changes, so the callback is invoked by hand. */
class IntersectionObserverMock {
  static lastInstance: IntersectionObserverMock;
  observed: Element[] = [];
  disconnected = false;
  threshold?: number | number[];

  constructor(
    private readonly callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit
  ) {
    this.threshold = options?.threshold;
    IntersectionObserverMock.lastInstance = this;
  }

  observe(target: Element): void {
    this.observed.push(target);
  }

  disconnect(): void {
    this.disconnected = true;
  }

  unobserve(): void {}

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  trigger(isIntersecting: boolean): void {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
}

describe('SearchFilterComponent', () => {
  let component: SearchFilterComponent;
  let fixture: ComponentFixture<SearchFilterComponent>;

  const nativeInput = () => fixture.nativeElement.querySelector('input') as HTMLInputElement;

  const searchButton = (): HTMLButtonElement =>
    Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Search')
    )!;

  const resetButton = (): HTMLButtonElement =>
    Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Reset')
    )!;

  beforeEach(async () => {
    IntersectionObserverMock.lastInstance = undefined as unknown as IntersectionObserverMock;
    (window as any).IntersectionObserver = IntersectionObserverMock;

    await TestBed.configureTestingModule({
      imports: [SearchFilterComponent],
      providers: [provideNoopAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts with an empty current search', () => {
    expect(component.currentSearch()).toBe('');
  });

  it('exposes a resetSearch output', () => {
    expect(component.resetSearch).toBeTruthy();
  });

  it('renders the default placeholder when none is given', () => {
    expect(nativeInput().placeholder).toBe('Search');
  });

  /***********************************/

  describe('ngOnInit', () => {
    it('seeds the current search from the search input', () => {
      const fresh = TestBed.createComponent(SearchFilterComponent);
      fresh.componentRef.setInput('search', 'cash');
      fresh.detectChanges();

      expect(fresh.componentInstance.currentSearch()).toBe('cash');
    });

    it('leaves the current search empty when the input is empty', () => {
      expect(component.currentSearch()).toBe('');
    });
  });

  /***********************************/

  describe('placeholder', () => {
    it('renders the given placeholder', () => {
      fixture.componentRef.setInput('placeholder', 'Search accounts');
      fixture.detectChanges();

      expect(nativeInput().placeholder).toBe('Search accounts');
    });

    it('falls back to the default placeholder when the value is cleared', () => {
      fixture.componentRef.setInput('placeholder', 'Search accounts');
      fixture.detectChanges();

      fixture.componentRef.setInput('placeholder', undefined);
      fixture.detectChanges();

      expect(nativeInput().placeholder).toBe('Search');
    });
  });

  /***********************************/

  describe('ngOnChanges', () => {
    it('resets the current search when the search input changes', () => {
      component.currentSearch.set('typed value');

      fixture.componentRef.setInput('search', 'external value');
      fixture.detectChanges();

      expect(component.currentSearch()).toBe('external value');
    });

    it('disconnects the observer when the search input changes', () => {
      const observer = IntersectionObserverMock.lastInstance;
      expect(observer.disconnected).toBe(false);

      fixture.componentRef.setInput('search', 'changed');
      fixture.detectChanges();

      expect(observer.disconnected).toBe(true);
    });

    it('keeps working when ngOnChanges runs before any observer exists', () => {
      // ngAfterViewInit is skipped here, so the observer is never assigned and the
      // optional chaining guard is what keeps this from throwing.
      const bare = TestBed.createComponent(SearchFilterComponent);
      bare.componentRef.setInput('search', 'value');
      bare.detectChanges();
      const noObserver: SearchFilterComponent = Object.create(bare.componentInstance);

      expect(() => noObserver.ngOnChanges()).not.toThrow();
      expect(noObserver.currentSearch()).toBe('value');
    });
  });

  /***********************************/

  describe('ngAfterViewInit', () => {
    it('observes the search input', () => {
      expect(IntersectionObserverMock.lastInstance.observed).toEqual([nativeInput()]);
    });

    it('creates the observer with a 0.1 threshold', () => {
      expect(IntersectionObserverMock.lastInstance.threshold).toBe(0.1);
    });

    it('focuses the search input after it intersects', fakeAsync(() => {
      const focus = spyOn(nativeInput(), 'focus');

      IntersectionObserverMock.lastInstance.trigger(true);
      tick(150);

      expect(focus).toHaveBeenCalledTimes(1);
      flush();
    }));

    it('does not focus the search input when it does not intersect', fakeAsync(() => {
      const focus = spyOn(nativeInput(), 'focus');

      IntersectionObserverMock.lastInstance.trigger(false);
      tick(150);

      expect(focus).not.toHaveBeenCalled();
    }));

    it('focuses the search input once when several entries are intersecting', fakeAsync(() => {
      const focus = spyOn(nativeInput(), 'focus');
      const callback = (IntersectionObserverMock.lastInstance as any)
        .callback as IntersectionObserverCallback;

      callback(
        [
          { isIntersecting: true } as IntersectionObserverEntry,
          { isIntersecting: false } as IntersectionObserverEntry,
          { isIntersecting: true } as IntersectionObserverEntry,
        ],
        IntersectionObserverMock.lastInstance as unknown as IntersectionObserver
      );
      tick(150);

      expect(focus).toHaveBeenCalledTimes(1);
      flush();
    }));

    it('does not focus the search input before the timeout elapses', fakeAsync(() => {
      const focus = spyOn(nativeInput(), 'focus');

      IntersectionObserverMock.lastInstance.trigger(true);
      tick(149);

      expect(focus).not.toHaveBeenCalled();
    }));

    it('creates a fresh observer when the component is initialised again', () => {
      const first = IntersectionObserverMock.lastInstance;

      const second = TestBed.createComponent(SearchFilterComponent);
      second.detectChanges();

      expect(IntersectionObserverMock.lastInstance).not.toBe(first);
    });
  });

  /***********************************/

  describe('search input', () => {
    it('updates the current search as the user types', () => {
      nativeInput().value = 'cash';
      nativeInput().dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.currentSearch()).toBe('cash');
    });

    it('emits searchChanged with the typed value on enter', () => {
      const emitted: string[] = [];
      component.searchChanged.subscribe(v => emitted.push(v));
      nativeInput().value = 'cash';
      nativeInput().dispatchEvent(new Event('input'));
      fixture.detectChanges();

      nativeInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(emitted).toEqual(['cash']);
    });

    it('emits an empty value on enter when nothing is typed', () => {
      const emitted: string[] = [];
      component.searchChanged.subscribe(v => emitted.push(v));

      nativeInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(emitted).toEqual(['']);
    });

    it('emits the value at the time of the key press, not a later one', () => {
      const emitted: string[] = [];
      component.searchChanged.subscribe(v => emitted.push(v));
      component.currentSearch.set('first');
      fixture.detectChanges();

      component.currentSearch.set('second');
      nativeInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(emitted).toEqual(['second']);
    });
  });

  /***********************************/

  describe('search button', () => {
    it('emits searchChanged with the current search', () => {
      const emitted: string[] = [];
      component.searchChanged.subscribe(v => emitted.push(v));
      component.currentSearch.set('cash');

      searchButton().click();

      expect(emitted).toEqual(['cash']);
    });

    it('does not clear the current search', () => {
      component.currentSearch.set('cash');

      searchButton().click();

      expect(component.currentSearch()).toBe('cash');
    });
  });

  /***********************************/

  describe('reset button', () => {
    it('emits resetSearch', () => {
      let resetCount = 0;
      component.resetSearch.subscribe(() => resetCount++);

      resetButton().click();

      expect(resetCount).toBe(1);
    });

    it('clears the current search', () => {
      component.currentSearch.set('cash');

      resetButton().click();
      fixture.detectChanges();

      expect(component.currentSearch()).toBe('');
    });

    it('clears the rendered input', () => {
      component.currentSearch.set('cash');
      fixture.detectChanges();

      resetButton().click();
      fixture.detectChanges();

      expect(nativeInput().value).toBe('');
    });

    it('does not emit searchChanged', () => {
      const emitted: string[] = [];
      component.searchChanged.subscribe(v => emitted.push(v));

      resetButton().click();

      expect(emitted).toEqual([]);
    });
  });

  /***********************************/

  describe('template rendering', () => {
    it('renders without errors', () => {
      expect(() => fixture.detectChanges()).not.toThrow();
    });

    it('renders without errors with a search value and placeholder', () => {
      fixture.componentRef.setInput('search', 'cash');
      fixture.componentRef.setInput('placeholder', 'Search accounts');

      expect(() => fixture.detectChanges()).not.toThrow();
    });
  });
});
