import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import fa from '@angular/common/locales/fa';
import { ApplicationConfig, inject, isDevMode, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { IconDefinition } from '@ant-design/icons-angular';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { faIR } from 'date-fns/locale/fa-IR';
import { provideNzDateFnsAdapter } from 'ng-zorro-antd/core/time';
import { fa_IR, provideNzI18n } from 'ng-zorro-antd/i18n';
import { provideNzIcons } from 'ng-zorro-antd/icon';

import {
  AccountBookFill,
  AlertFill,
  AlertOutline,
  StarFill,
  StarOutline,
} from '@ant-design/icons-angular/icons';
import { NzDrawerService } from 'ng-zorro-antd/drawer';
import { NzModalService } from 'ng-zorro-antd/modal';
import { routes } from './app.routes';
import { globalInterceptor } from './core/interceptor/http.interceptors';
import { SessionService } from './core/service/session.service';

registerLocaleData(fa);

const icons: IconDefinition[] = [AccountBookFill, AlertFill, AlertOutline, StarFill, StarOutline];

// RTL direction comes from <html dir="rtl"> in index.html.
// The CDK Dir directive (selector: '[dir]') auto-reads the inherited DOM attribute
// and provides Directionality with value='rtl'. No explicit provider needed.
export const appConfig: ApplicationConfig = {
  providers: [
    NzModalService,
    NzDrawerService,
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi(), withInterceptors([globalInterceptor])),
    provideAppInitializer(() => inject(SessionService).initialize()),
    provideNzIcons(icons),
    provideNzI18n(fa_IR),
    provideNzDateFnsAdapter({ locale: faIR, firstDayOfWeek: 6 }),
    provideStoreDevtools({
      maxAge: 25, // Retains last 25 states
      logOnly: !isDevMode(), // Restrict extension to log-only mode
      autoPause: true, // Pauses recording actions and state changes when the extension window is not open
      trace: false, //  If set to true, will include stack trace for every dispatched action, so you can see it in trace tab jumping directly to that part of code
      traceLimit: 75, // maximum stack trace frames to be stored (in case trace option was provided as true)
      connectInZone: true, // If set to true, the connection is established within the Angular zone
    }),
  ],
};
