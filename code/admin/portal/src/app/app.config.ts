import { ApplicationConfig } from '@angular/core';
import { provideCore } from './core/core';
import { routes } from './app.routes';
import { provideNzDateAdapter } from 'ng-zorro-antd/core/time';
import { JalaliDateAdapter } from './ui/jalali-calendar/jalali-date-adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideCore({ routes }),
    provideNzDateAdapter(JalaliDateAdapter, { locale: 'fa-IR', firstDayOfWeek: 6 }),
  ],
};
