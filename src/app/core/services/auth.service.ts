import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { catchError, of } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { AUTH_CONFIG } from '../auth/auth.config';
import { TokenStore, TokenResponse } from '../auth/token.store';
import {
  generateCodeVerifier, generateCodeChallenge,
  generateState, generateNonce, validateState,
} from '../auth/pkce.util';
import { NotificationService } from './notification.service';
import { PermissionService } from './permission.service';
import { User } from '../models/auth.model';

// Claves temporales en localStorage durante el flujo OAuth
const PKCE_VERIFIER_KEY    = 'pkce_code_verifier';
const OAUTH_STATE_KEY      = 'oauth_state';
const OAUTH_NONCE_KEY      = 'oauth_nonce';
const OAUTH_LOGIN_LOCK_KEY = 'oauth_login_lock';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject    = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  public currentUser$    = this.currentUserSubject.asObservable();
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private loginStartPromise: Promise<void> | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private tokenStore: TokenStore,
    private notificationService: NotificationService,
    private permissionService: PermissionService,
  ) {}

  // ===================== INICIO DE SESION CON PAR + PKCE =====================

  async startLogin(): Promise<void> {
    if (this.loginStartPromise) return this.loginStartPromise;
    if (this.hasPendingOAuthFlow()) return;

    this.loginStartPromise = this.beginLogin();
    try {
      await this.loginStartPromise;
    } finally {
      this.loginStartPromise = null;
    }
  }

  private async beginLogin(): Promise<void> {
    const codeVerifier  = generateCodeVerifier();
    const codeChallenge = await generateCodeChallenge(codeVerifier);
    const state         = generateState();
    const nonce         = generateNonce();

    localStorage.setItem(OAUTH_LOGIN_LOCK_KEY, Date.now().toString());
    localStorage.setItem(PKCE_VERIFIER_KEY, codeVerifier);
    localStorage.setItem(OAUTH_STATE_KEY,   state);
    localStorage.setItem(OAUTH_NONCE_KEY,   nonce);

    const parBody = new URLSearchParams({
      response_type:         'code',
      client_id:             AUTH_CONFIG.clientId,
      redirect_uri:          AUTH_CONFIG.redirectUri,
      code_challenge:        codeChallenge,
      code_challenge_method: 'S256',
      state,
      nonce,
      scope:                 AUTH_CONFIG.scopes,
      audience:              AUTH_CONFIG.audience,
    });

    const parResponse = await firstValueFrom(
      this.http.post<{ request_uri: string; expires_in: number }>(
        AUTH_CONFIG.endpoints.par,
        parBody.toString(),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      )
    );

    if (!parResponse?.request_uri) {
      throw new Error('El servidor de autenticacion no devolvio request_uri');
    }

    const authorizeUrl = new URL(AUTH_CONFIG.endpoints.authorize);
    authorizeUrl.searchParams.set('client_id',   AUTH_CONFIG.clientId);
    authorizeUrl.searchParams.set('request_uri', parResponse.request_uri);
    authorizeUrl.searchParams.set('audience',    AUTH_CONFIG.audience);

    window.location.href = authorizeUrl.toString();
  }

  // ===================== MANEJO DEL CALLBACK =====================

  async handleCallback(code: string, state: string): Promise<void> {
    const storedState  = localStorage.getItem(OAUTH_STATE_KEY);
    const codeVerifier = localStorage.getItem(PKCE_VERIFIER_KEY);

    if (!validateState(state, storedState)) {
      this.clearOAuthSession();
      throw new Error('state_mismatch: El parametro state no coincide. Posible ataque CSRF.');
    }
    if (!codeVerifier) {
      this.clearOAuthSession();
      throw new Error('missing_verifier: No se encontro code_verifier. Reinicia el proceso de login.');
    }

    const tokenBody = new URLSearchParams({
      grant_type:    'authorization_code',
      client_id:     AUTH_CONFIG.clientId,
      code,
      redirect_uri:  AUTH_CONFIG.redirectUri,
      code_verifier: codeVerifier,
    });

    const tokenResponse = await firstValueFrom(
      this.http.post<TokenResponse>(
        AUTH_CONFIG.endpoints.token,
        tokenBody.toString(),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      )
    );

    this.tokenStore.setTokens(tokenResponse);
    this.isAuthenticatedSubject.next(true);
    this.clearOAuthSession();

    await this.fetchUserInfo();
    this.router.navigate(['/dashboard']);
  }

  // ===================== USER INFO =====================

  async fetchUserInfo(): Promise<void> {
    const token = this.tokenStore.getAccessToken();
    if (!token) return;

    const userInfo = await firstValueFrom(
      this.http.get<any>(AUTH_CONFIG.endpoints.userinfo, {
        headers: { Authorization: `${this.tokenStore.getTokenType()} ${token}` },
      })
    );

    if (userInfo) {
      const serverRole     = userInfo.roles?.[0];
      const serverPerson   = userInfo.person;
      const serverArea     = userInfo.area;
      const serverFacility = userInfo.facility;

      const user: User = {
        id:          userInfo.sub ?? userInfo.user?.id ?? '',
        username:    userInfo.email ?? '',
        name:        (userInfo.name ?? `${userInfo.given_name ?? ''} ${userInfo.family_name ?? ''}`.trim()) || 'Usuario SEMOVI',
        email:       userInfo.email ?? '',
        is_active:   userInfo.user?.isActive,
        is_verified: userInfo.user?.isVerified,
        last_login:  userInfo.user?.lastLogin,
        role:        serverRole?.name ?? serverRole?.key ?? 'Usuario',
        role_id:     serverRole?.id ?? null,
        person: serverPerson ? {
          id:               serverPerson.id,
          first_name:       serverPerson.firstName  ?? '',
          last_name:        serverPerson.lastName   ?? '',
          second_last_name: serverPerson.secondLastName ?? undefined,
          email:            serverPerson.email      ?? userInfo.email ?? '',
          phone:            serverPerson.phone      ?? undefined,
          position:         userInfo.position?.name ?? undefined,
        } : undefined,
        area: serverArea ? {
          id:          serverArea.id,
          name:        serverArea.name,
          description: serverArea.description,
        } : undefined,
        instalacion: serverFacility ? {
          id:   serverFacility.id,
          name: serverFacility.name,
        } : undefined,
      };

      this.currentUserSubject.next(user);

      const permissions: string[] = Array.isArray(userInfo.permissions)
        ? userInfo.permissions
        : [];
      this.permissionService.loadPermissions(permissions, user.role ?? '');
    }
  }

  // ===================== CIERRE DE SESION =====================

  async logout(): Promise<void> {
    const token = this.tokenStore.getAccessToken();

    if (token) {
      const revokeBody = new URLSearchParams({
        token,
        client_id: AUTH_CONFIG.clientId,
      });
      await firstValueFrom(
        this.http.post(
          AUTH_CONFIG.endpoints.revoke,
          revokeBody.toString(),
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
        ).pipe(catchError(() => of(null)))
      );
    }

    this.tokenStore.clearTokens();
    this.permissionService.clearPermissions();
    this.clearOAuthSession();
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.router.navigate(['/login']);
  }

  // ===================== ESTADO =====================

  isAuthenticated(): boolean {
    return !this.tokenStore.isAccessTokenExpired();
  }

  getAccessToken(): string | null {
    return this.tokenStore.getAccessToken();
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  clearSession(): void {
    this.tokenStore.clearTokens();
    this.permissionService.clearPermissions();
    this.clearOAuthSession();
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
  }

  // ===================== HELPERS PRIVADOS =====================

  private clearOAuthSession(): void {
    localStorage.removeItem(PKCE_VERIFIER_KEY);
    localStorage.removeItem(OAUTH_STATE_KEY);
    localStorage.removeItem(OAUTH_NONCE_KEY);
    localStorage.removeItem(OAUTH_LOGIN_LOCK_KEY);
  }

  private hasPendingOAuthFlow(): boolean {
    const lock = localStorage.getItem(OAUTH_LOGIN_LOCK_KEY);
    if (!lock) return false;
    // El lock expira en 5 minutos
    return (Date.now() - parseInt(lock)) < 5 * 60 * 1000;
  }
}
