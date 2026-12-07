import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';

import { hasLoggedInGuard } from './has-logged-in.guard';

describe('hasLoggedInGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) => 
      TestBed.runInInjectionContext(() => hasLoggedInGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });
});
