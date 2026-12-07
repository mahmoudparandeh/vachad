import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, EMPTY, from, switchMap, takeUntil, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiError, mapApiError } from '../api/api-error';
import { SUPPRESS_GLOBAL_HTTP_ERROR_TOAST } from '../model/http-context-token';
import { SessionService } from '../service/session.service';

export const globalInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionService);
  const message = inject(NzMessageService);
  if (!request.url.startsWith(`${environment.apiUrl}/`)) return next(request);
  const path = request.url.slice(environment.apiUrl.length).split('?')[0];
  if (path.startsWith('/website/')) return next(request);
  const authEndpoint = /^\/(?:admin\/)?auth\//.test(path);
  const protectedAuth = /\/(?:me|available-roles|switch-role|logout|logout-all)$/.test(path);
  const protectedRequest = !authEndpoint || protectedAuth;
  const dispatch = () => {
    const token = session.getToken();
    const authenticated = (accessToken: string | null) => request.clone({
      setHeaders: { version: environment.appVersion, ...(protectedRequest && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    });
    const response = next(authenticated(token)).pipe(catchError((error: unknown) => {
      const safe = mapApiError(error);
      if (protectedRequest && (safe.code === 'ROLE_SELECTION_REQUIRED' || safe.code === 'NO_USABLE_ROLES')) {
        session.expire();
        return throwError(() => safe);
      }
      const recoverable = !authEndpoint || /\/(?:available-roles|switch-role)$/.test(path);
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !protectedRequest || !recoverable || !token) {
        return throwError(() => error);
      }
      // The queued request may have used the previous access token during one shared refresh.
      const refresh = session.getToken() !== token && session.getToken()
        ? next(authenticated(session.getToken()))
        : session.refreshAccess().pipe(switchMap((accessToken) => accessToken ? next(authenticated(accessToken)) : EMPTY));
      return refresh.pipe(catchError((retryError: unknown) => {
        const safe = mapApiError(retryError);
        if (safe.status === 401 || ['ROLE_SELECTION_REQUIRED', 'NO_USABLE_ROLES'].includes(safe.code)) session.expire();
        return throwError(() => retryError);
      }));
    }));
    const scoped = authEndpoint ? response : response.pipe(takeUntil(session.requestsCancelled$));
    return scoped.pipe(catchError((error: unknown) => {
      const safe = mapApiError(error);
      if (!request.context.get(SUPPRESS_GLOBAL_HTTP_ERROR_TOAST)) message.error(safe.message);
      return throwError(() => safe);
    }));
  };
  // /me and revocation must use the candidate token without recursively awaiting bootstrap.
  const internalAuth = authEndpoint && (!protectedAuth || /\/(?:me|logout|logout-all)$/.test(path));
  return protectedRequest && !internalAuth && session.requiresValidation()
    ? from(session.initialize()).pipe(switchMap(() => session.isLoggedIn() ? dispatch() : throwError(() => new ApiError('دوباره وارد شوید.', 401, 'SESSION_EXPIRED'))))
    : dispatch();
};
