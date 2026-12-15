import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpStatusCode,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, Observable, of, switchMap, throwError } from 'rxjs';
import {
  HTTP_ERROR_LOG_MESSAGES,
  HTTP_ERROR_LOG_SCOPE,
  RETRIED_AFTER_REFRESH,
} from '@core/constants/http-error.constants';
import { APP_ROUTES } from '@core/constants/routes.constants';
import {
  isApiUrl,
  isAuthApiUrl,
  isAuthTokenLifecycleUrl,
} from '@core/helpers/api-url/api-url.helper';
import { logDebug } from '@core/helpers/debug-log/debug-log.helper';
import { buildHttpErrorToast, isHttpErrorStatus } from '@core/helpers/http-error/http-error.helper';
import { AuthService } from '../../services/auth/auth.service';
import { ToasterService } from '../../services/toaster/toaster.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasterService = inject(ToasterService);
  const authService = inject(AuthService);
  const router = inject(Router);

  const send = (request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> => {
    const alreadyRetried = request.context.get(RETRIED_AFTER_REFRESH);

    return next(request).pipe(
      catchError((error: HttpErrorResponse) => {
        logDebug(HTTP_ERROR_LOG_SCOPE, HTTP_ERROR_LOG_MESSAGES.REQUEST_FAILED, {
          status: error.status,
          url: request.url,
          alreadyRetried,
        });

        // Only our own API may trigger a refresh: a 401 from a third party says nothing about our session.
        const shouldRefreshSession =
          error.status === HttpStatusCode.Unauthorized &&
          isApiUrl(request.url) &&
          !isAuthApiUrl(request.url) &&
          !alreadyRetried;

        if (shouldRefreshSession) {
          return authService.refreshToken().pipe(
            switchMap((response) => {
              if (!response?.accessToken) {
                logDebug(HTTP_ERROR_LOG_SCOPE, HTTP_ERROR_LOG_MESSAGES.MISSING_ACCESS_TOKEN);
                return throwError(() => new Error(HTTP_ERROR_LOG_MESSAGES.MISSING_ACCESS_TOKEN));
              }

              return of(response.accessToken);
            }),
            // Only a failed refresh ends the session; a failure of the retried request does not.
            catchError((refreshError) => {
              authService.clearSession();
              router.navigate([APP_ROUTES.LOGIN]);
              return throwError(() => refreshError);
            }),
            switchMap((accessToken) =>
              send(
                request.clone({
                  setHeaders: { Authorization: `Bearer ${accessToken}` },
                  context: request.context.set(RETRIED_AFTER_REFRESH, true),
                }),
              ),
            ),
          );
        }

        if (isHttpErrorStatus(error.status) && !isAuthTokenLifecycleUrl(request.url)) {
          const { title, message } = buildHttpErrorToast(error);
          toasterService.danger(title, message);
        }

        if (error.status === HttpStatusCode.Forbidden) {
          router.navigate([APP_ROUTES.NOT_PERMISSION]);
        }

        return throwError(() => error);
      }),
    );
  };

  return send(req);
};
