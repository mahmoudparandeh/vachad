import {
  ErrorHandler,
  makeEnvironmentProviders,
  provideBrowserGlobalErrorListeners,
  inject,
  provideAppInitializer,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, type Routes, withComponentInputBinding } from '@angular/router';
import { provideNzI18n, fa_IR } from 'ng-zorro-antd/i18n';
import { provideNzConfig } from 'ng-zorro-antd/core/config';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import {
  AppstoreOutline,
  ArrowLeftOutline,
  BankOutline,
  CalendarOutline,
  CheckCircleOutline,
  CloseOutline,
  DownloadOutline,
  EditOutline,
  FileOutline,
  FilterOutline,
  HomeOutline,
  InfoCircleOutline,
  LogoutOutline,
  MenuOutline,
  PlusOutline,
  ReloadOutline,
  SafetyCertificateOutline,
  SearchOutline,
  SendOutline,
  SettingOutline,
  TeamOutline,
  UserOutline,
} from '@ant-design/icons-angular/icons';
import { bearerInterceptor, errorInterceptor } from './auth/http-interceptors';
import { Diagnostics } from './diagnostics/diagnostics';
import { AuthApi } from './auth/auth-api';

export function provideCore(options: { routes: Routes }) {
  return makeEnvironmentProviders([
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() => inject(AuthApi).restore()),
    provideRouter(options.routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([bearerInterceptor, errorInterceptor])),
    { provide: ErrorHandler, useExisting: Diagnostics },
    provideNzI18n(fa_IR),
    provideNzConfig({ theme: { primaryColor: '#2463eb' }, modal: { nzDirection: 'rtl' } }),
    provideNzIcons([
      AppstoreOutline,
      ArrowLeftOutline,
      BankOutline,
      CalendarOutline,
      CheckCircleOutline,
      CloseOutline,
      DownloadOutline,
      EditOutline,
      FileOutline,
      FilterOutline,
      HomeOutline,
      InfoCircleOutline,
      LogoutOutline,
      MenuOutline,
      PlusOutline,
      ReloadOutline,
      SafetyCertificateOutline,
      SearchOutline,
      SendOutline,
      SettingOutline,
      TeamOutline,
      UserOutline,
    ]),
  ]);
}
