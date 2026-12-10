import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { BankOutline, SafetyCertificateOutline, TeamOutline, ArrowLeftOutline } from '@ant-design/icons-angular/icons';
import { AuthPage } from './auth-page';
import { AuthApi } from '../../../../core/auth/auth-api';

describe('Administrator identification', () => {
  it('starts with only national code before offering any authentication method', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNzIcons([BankOutline, SafetyCertificateOutline, TeamOutline, ArrowLeftOutline]),
        { provide: AuthApi, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(AuthPage);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect([...root.querySelectorAll('input')].map((element) => element.autocomplete)).toEqual(['username']);
    expect(root.textContent).toContain('ادامه');
  });
});
