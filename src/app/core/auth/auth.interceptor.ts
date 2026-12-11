import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { safeReturnUrl } from './auth.models';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  // CookieとCSRFトークンを外部URLへ転送しない。
  if (!request.url.startsWith('/api/')) return next(request);
  const auth = inject(AuthService);
  const router = inject(Router);
  const send = (header?: { headerName: string; token: string }) => next(request.clone({
    withCredentials: true,
    ...(header ? { setHeaders: { [header.headerName]: header.token } } : {}),
  }));
  const response = ['GET', 'HEAD', 'OPTIONS'].includes(request.method)
    ? send() : from(auth.csrf()).pipe(switchMap(token => send(token)));
  return response.pipe(catchError((error: unknown) => {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) auth.clearCsrf();
      if (error.status === 401 && !request.url.startsWith('/api/auth/')) {
        auth.clear();
        void router.navigate(['/login'], { queryParams: { returnUrl: safeReturnUrl(router.url), expired: '1' } });
      }
    }
    // 変更操作を自動再送しない。二重割当・二重承認を防ぐ。
    return throwError(() => error);
  }));
};
