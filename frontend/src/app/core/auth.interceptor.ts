// An HTTP interceptor runs on EVERY request the app makes. This one:
//  1. adds "Authorization: Bearer <token>" to our API calls
//  2. if the API answers 401 (token expired), silently refreshes the token once
//     and retries the original request, so the user never notices.
//
// In the old app every component read the token from localStorage and built headers itself.

import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

// These calls must never trigger an automatic refresh (that would loop forever).
const NO_RETRY = [
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/refresh',
  '/api/v1/auth/logout',
];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);

  const auth = inject(AuthService);
  const withToken = (request: HttpRequest<unknown>) => {
    const token = auth.getAccessToken();
    return token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;
  };

  return next(withToken(req)).pipe(
    catchError((err: unknown) => {
      const expired = err instanceof HttpErrorResponse && err.status === 401;
      if (!expired || NO_RETRY.includes(req.url)) return throwError(() => err);

      return auth.refresh().pipe(
        switchMap(() => next(withToken(req))),
        catchError((refreshErr: unknown) => {
          // Only log out if the *refresh* itself was rejected.
          if (
            refreshErr instanceof HttpErrorResponse &&
            refreshErr.url?.includes('/auth/refresh')
          ) {
            auth.sessionExpired();
          }
          return throwError(() => refreshErr);
        }),
      );
    }),
  );
};
