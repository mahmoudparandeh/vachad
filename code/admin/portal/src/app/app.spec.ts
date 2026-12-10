import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { signedIn } from './core/auth/guards';
import { Component } from '@angular/core';
@Component({ selector: 'test-login', templateUrl: './core/testing/login-page.html' })
class Login {}
@Component({ selector: 'test-private', templateUrl: './core/testing/private-page.html' })
class Private {}
describe('Protected navigation', () => {
  it('redirects an unauthenticated visitor to login', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'private', component: Private, canActivate: [signedIn] },
          { path: 'auth/login', component: Login },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/private');
    expect(harness.routeNativeElement?.textContent).toContain('ورود به حساب');
  });
});
