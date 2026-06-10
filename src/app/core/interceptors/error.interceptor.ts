import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../../shared/services/notification.service';
import { AuthService } from '../services/auth.service';
import { AUTH_CONFIG } from '../auth/auth.config';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notificationService = inject(NotificationService);
  const authService         = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Ha ocurrido un error inesperado';

      if (error.error instanceof ErrorEvent) {
        errorMessage = `Error: ${error.error.message}`;
      } else {
        switch (error.status) {
          case 401:
            errorMessage = 'Sesión inválida o expirada. Redirigiendo al inicio de sesión…';
            // Solo re-iniciar login si el 401 viene de la API (no del auth server)
            if (!req.url.startsWith(AUTH_CONFIG.serverBaseUrl)) {
              authService.clearSession();
              authService.startLogin().catch(() => {});
            }
            break;
          case 403:
            errorMessage = 'No tienes permisos para realizar esta acción.';
            break;
          case 404:
            errorMessage = 'Recurso no encontrado.';
            break;
          case 500:
            errorMessage = 'Error interno del servidor.';
            break;
          default:
            errorMessage = error.error?.message || `Error ${error.status}: ${error.statusText}`;
        }
      }

      if (error.status !== 401 && !req.headers.has('X-Silent-Error')) {
        notificationService.error('Error', errorMessage);
      }

      return throwError(() => error);
    })
  );
};
