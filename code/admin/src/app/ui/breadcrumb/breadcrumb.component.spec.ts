import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BreadcrumbComponent } from './breadcrumb.component';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { of } from 'rxjs';

describe('BreadcrumbComponent', () => {
  let component: BreadcrumbComponent;
  let fixture: ComponentFixture<BreadcrumbComponent>;
  let routerSpy: Pick<Router, 'navigate' | 'events'>;
  let activatedRouteSpy: Pick<ActivatedRoute, 'root'>;

  const mockRouteSnapshot = (url: string[], data: Record<string, unknown> = {}) => ({
    snapshot: {
      url: url.map(path => ({ path })),
      data,
      queryParams: {},
    },
    children: [],
  });

  beforeEach(() => {
    routerSpy = { navigate: vi.fn(),
      events: of(new NavigationEnd(1, '/home', '/home')),
    };
    activatedRouteSpy = { root: mockRouteSnapshot(['home']) as unknown as ActivatedRoute };

    TestBed.configureTestingModule({
      imports: [BreadcrumbComponent], // Assuming it's standalone
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: activatedRouteSpy },
      ],
    });

    fixture = TestBed.createComponent(BreadcrumbComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should update breadcrumbs on NavigationEnd event', () => {
    component.ngOnInit(); // Trigger the initialization
    expect(component.breadcrumbs()).toEqual([]);
  });

  it('should generate breadcrumbs correctly', () => {
    const mockRoute = {
      root: {
        path: 'home',
        children: [
          mockRouteSnapshot(['home'], { breadcrumb: 'Home' }),
          mockRouteSnapshot(['about'], { breadcrumb: 'About' }),
        ],
      },
    };

    const result = component['createBreadcrumbs'](mockRoute.root as unknown as ActivatedRoute);

    expect(result).toEqual([
      {
        label: 'Home',
        url: '/home',
        icon: undefined,
        disabled: undefined,
        iconType: undefined,
        queryParams: {},
      },
      {
        label: 'About',
        url: '/home/about',
        icon: undefined,
        disabled: undefined,
        iconType: undefined,
        queryParams: {},
      },
    ]);
  });

  it('should avoid duplicate breadcrumbs', () => {
    const mockRoute = {
      root: {
        children: [
          mockRouteSnapshot([''], { breadcrumb: 'Dashboard' }),
          mockRouteSnapshot([''], { breadcrumb: 'Dashboard' }), // Duplicate breadcrumb
        ],
      },
    };

    const result = component['createBreadcrumbs'](mockRoute.root as unknown as ActivatedRoute);

    expect(result).toEqual([
      {
        label: 'Dashboard',
        url: '',
        icon: undefined,
        disabled: undefined,
        iconType: undefined,
        queryParams: {},
      },
    ]);
  });

  it('should handle routes without breadcrumbs', () => {
    const mockRoute = {
      root: {
        children: [
          mockRouteSnapshot(['home'], { breadcrumb: 'Home' }),
          mockRouteSnapshot(['settings'], {}), // No breadcrumb for settings
        ],
      },
    };

    const result = component['createBreadcrumbs'](mockRoute.root as unknown as ActivatedRoute);

    expect(result).toEqual([
      {
        label: 'Home',
        url: '/home',
        icon: undefined,
        disabled: undefined,
        iconType: undefined,
        queryParams: {},
      },
    ]);
  });

  it('should handle empty routes', () => {
    const mockRoute = {
      root: {
        children: [],
      },
    };

    const result = component['createBreadcrumbs'](mockRoute.root as unknown as ActivatedRoute);

    expect(result).toEqual([]);
  });
});
