import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AUTH_CONFIG } from '../auth/auth.config';
import { TokenStore } from '../auth/token.store';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenStore = inject(TokenStore);

  // Omitir Authorization en todas las llamadas al auth server
  // (par, authorize, token, userinfo, revoke) para evitar conflictos.
  if (req.url.startsWith(AUTH_CONFIG.serverBaseUrl)) {
    return next(req);
  }

  const token = tokenStore.getAccessToken();

  if (token) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `${tokenStore.getTokenType()} ${token}`
      }
    });
    return next(authReq);
  }

  return next(req);
};
