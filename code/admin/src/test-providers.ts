import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { provideNzNoAnimation } from 'ng-zorro-antd/core/animation';
import { provideNzDateFnsAdapter } from 'ng-zorro-antd/core/time';
import { NzDrawerService } from 'ng-zorro-antd/drawer';
import { fa_IR, provideNzI18n } from 'ng-zorro-antd/i18n';
import { NzModalService } from 'ng-zorro-antd/modal';

// Mirror application infrastructure; all HTTP requests remain local to tests.
export default [
  provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
  provideNoopAnimations(), provideNzNoAnimation(), provideNzDateFnsAdapter(),
  provideNzI18n(fa_IR), NzModalService, NzDrawerService,
];
