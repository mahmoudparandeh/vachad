import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AppError, appError } from '../api/app-error';
import { Diagnostics } from '../diagnostics/diagnostics';
import { Session } from './session';
import { SessionRefresh } from './session-refresh';
import { API_ENVIRONMENT, apiBaseUrl } from '../api/api-config';

export const bearerInterceptor: HttpInterceptorFn = (request, next) => {
  const environment = inject(API_ENVIRONMENT);
  if (!environment.apiBaseUrl || !request.url.startsWith(apiBaseUrl(environment) + '/api/v1/'))
    return next(request);
  const session = inject(Session);
  const refresh = inject(SessionRefresh);
  const router = inject(Router);
  const authPublic =
    /\/auth\/(identify|login\/|first-login\/|forgot-password\/|select-role|refresh)/.test(
      request.url,
    );
  const token = authPublic ? undefined : session.accessToken();
  const outgoing = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;
  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (
        !(error instanceof AppError) ||
        error.status !== 401 ||
        authPublic ||
        !token ||
        request.url.endsWith('/auth/me')
      )
        return throwError(() => error);
      const rotated = token !== session.accessToken() && session.authenticated();
      return from(rotated ? Promise.resolve(true) : refresh.refresh()).pipe(
        switchMap((ok) => {
          if (ok && session.accessToken())
            return next(
              request.clone({ setHeaders: { Authorization: `Bearer ${session.accessToken()}` } }),
            );
          if (!session.selection()) {
            session.clear();
            void router.navigateByUrl('/auth/login');
          }
          return throwError(() => error);
        }),
      );
    }),
  );
};

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const diagnostics = inject(Diagnostics);
  return next(request).pipe(
    catchError((error: unknown) => {
      const mapped =
        error instanceof HttpErrorResponse ? appError(error.error, error.status) : appError(error);
      diagnostics.handleError(mapped);
      return throwError(() => mapped);
    }),
  );
};
