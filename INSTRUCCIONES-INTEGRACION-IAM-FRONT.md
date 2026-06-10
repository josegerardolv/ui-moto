# Instrucciones de Integración IAM — Rama `integracion-iam`

> **Objetivo:** Reproducir en otra rama todos los cambios realizados para migrar el sistema de autenticación de un formulario usuario/contraseña propio a un flujo **OAuth 2.0 Authorization Code + PKCE con PAR (Pushed Authorization Request)**, usando el servidor IAM de SEMOVI Oaxaca.
>
> **Rama origen:** `integracion-iam`  
> **Base de comparación:** `develop`  
> **Commits involucrados:** `9a6220b implementacion completa con IAM` → `d4582c2 correcciones con IAM`

---

## Índice

1. [Resumen general de cambios](#1-resumen-general-de-cambios)
2. [Paso 1 — Actualizar los entornos (`environment.ts` y `environment.prod.ts`)](#2-paso-1--actualizar-los-entornos)
3. [Paso 2 — Crear `auth.config.ts`](#3-paso-2--crear-authconfigts)
4. [Paso 3 — Crear `pkce.util.ts`](#4-paso-3--crear-pkceutilts)
5. [Paso 4 — Crear `token.store.ts`](#5-paso-4--crear-tokenstorets)
6. [Paso 5 — Reescribir `auth.service.ts`](#6-paso-5--reescribir-authservicets)
7. [Paso 6 — Reescribir `permission.service.ts`](#7-paso-6--reescribir-permissionservicets)
8. [Paso 7 — Actualizar `idle-session.service.ts`](#8-paso-7--actualizar-idle-sessionservicets)
9. [Paso 8 — Actualizar `auth.guard.ts`](#9-paso-8--actualizar-authguardts)
10. [Paso 9 — Crear `permission.guard.ts`](#10-paso-9--crear-permissionguardts)
11. [Paso 10 — Actualizar `auth.interceptor.ts`](#11-paso-10--actualizar-authinterceptorts)
12. [Paso 11 — Actualizar `error.interceptor.ts`](#12-paso-11--actualizar-errorinterceptorts)
13. [Paso 12 — Crear `auth-callback.component.ts`](#13-paso-12--crear-auth-callbackcomponentts)
14. [Paso 13 — Reescribir `login.component.ts`](#14-paso-13--reescribir-logincomponentts)
15. [Paso 14 — Actualizar `app.routes.ts`](#15-paso-14--actualizar-approutests)
16. [Paso 15 — Actualizar `app.component.ts`](#16-paso-15--actualizar-appcomponentts)
17. [Paso 16 — Actualizar `sidebar-menu.config.ts`](#17-paso-16--actualizar-sidebar-menuconfigts)
18. [Paso 17 — Actualizar `sidebar.component.ts`](#18-paso-17--actualizar-sidebarcomponentts)
19. [Paso 18 — Actualizar `header.component.ts`](#19-paso-18--actualizar-headercomponentts)
20. [Paso 19 — Actualizar `layout-wrapper.component.ts`](#20-paso-19--actualizar-layout-wrappercomponentts)
21. [Paso 20 — Actualizar `dashboard.component.ts` y `.html`](#21-paso-20--actualizar-dashboardcomponent)
22. [Paso 21 — Actualizar `informacion.component.ts`](#22-paso-21--actualizar-informacioncomponentts)
23. [Paso 22 — Eliminar `mock-login.helper.ts`](#23-paso-22--eliminar-mock-loginhelpts)
24. [Paso 23 — Crear `PERMISOS.md` (referencia de permisos)](#24-paso-23--crear-permisosmd)

---

## 1. Resumen general de cambios

| Tipo | Archivo | Acción |
|------|---------|--------|
| Nuevo | `src/environments/environment.ts` | Añadir bloque `auth` |
| Nuevo | `src/environments/environment.prod.ts` | Añadir bloque `auth` |
| Nuevo | `src/app/core/auth/auth.config.ts` | Crear — Configuración OAuth desde environment |
| Nuevo | `src/app/core/auth/pkce.util.ts` | Crear — Utilidades PKCE (verifier, challenge, state, nonce) |
| Nuevo | `src/app/core/auth/token.store.ts` | Crear — Almacén de tokens en memoria |
| Nuevo | `src/app/core/guards/permission.guard.ts` | Crear — Guard de permisos IAM |
| Nuevo | `src/app/features/auth-callback/auth-callback.component.ts` | Crear — Callback OAuth |
| Modificado | `src/app/core/services/auth.service.ts` | Reescribir — Flujo PAR + PKCE |
| Modificado | `src/app/core/services/permission.service.ts` | Reescribir — Permisos planos del IAM |
| Modificado | `src/app/core/services/idle-session.service.ts` | Pequeño ajuste de logout |
| Modificado | `src/app/core/guards/auth.guard.ts` | Simplificar |
| Modificado | `src/app/core/interceptors/auth.interceptor.ts` | Usar `TokenStore` |
| Modificado | `src/app/core/interceptors/error.interceptor.ts` | 401 usa `startLogin()` |
| Modificado | `src/app/app.routes.ts` | Añadir `permissionGuard` y ruta callback |
| Modificado | `src/app/app.component.ts` | Lógica de layout simplificada |
| Modificado | `src/app/shared/components/login/login.component.ts` | Reescribir — Sin formulario |
| Modificado | `src/app/shared/components/header/header.component.ts` | Fix rol como array |
| Modificado | `src/app/shared/components/sidebar/sidebar-menu.config.ts` | Campo `permissions` |
| Modificado | `src/app/shared/components/sidebar/sidebar.component.ts` | `hasPermission(item)` |
| Modificado | `src/app/shared/layout/layout-wrapper.component.ts` | z-index y sidebar |
| Modificado | `src/app/features/dashboard/dashboard.component.ts` | Inyectar `PermissionService` |
| Modificado | `src/app/features/dashboard/dashboard.component.html` | Ocultar botones por permiso |
| Modificado | `src/app/features/informacion/informacion.component.ts` | Blob preview, PDF validation |
| Eliminado | `src/app/shared/components/login/mock-login.helper.ts` | Borrar |

---

## 2. Paso 1 — Actualizar los entornos

### `src/environments/environment.ts`

Reemplazar el contenido completo del archivo con:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000',

  auth: {
    serverBaseUrl: 'https://auth.sandbox.semovioaxaca.gob.mx',
    clientId: 'a4c33849-310a-4e03-ae3d-e935254b592d',
    audience: 'semovi-mototaxi',
    redirectUri: 'http://localhost:4200/auth/callback',
    scopes: 'openid profile email',
    endpoints: {
      par:       'https://auth.sandbox.semovioaxaca.gob.mx/api/oauth/par',
      authorize: 'https://auth.sandbox.semovioaxaca.gob.mx/oauth/authorize',
      token:     'https://auth.sandbox.semovioaxaca.gob.mx/api/oauth/token',
      userinfo:  'https://auth.sandbox.semovioaxaca.gob.mx/api/oauth/userinfo',
      revoke:    'https://auth.sandbox.semovioaxaca.gob.mx/api/oauth/revoke',
    }
  },

  app: {
    name: 'SEMOVI Oaxaca',
    version: '1.0.0',
    description: 'Sistema de Registro SEMOVI Oaxaca'
  }
};
```

### `src/environments/environment.prod.ts`

Mismo bloque `auth`, pero con los endpoints de producción (ajustar las URLs según el servidor real):

```typescript
export const environment = {
  production: true,
  apiUrl: 'http://localhost:3000', // TODO: URL de producción

  auth: {
    serverBaseUrl: 'https://auth.sandbox.semovioaxaca.gob.mx',
    clientId: 'a4c33849-310a-4e03-ae3d-e935254b592d',
    audience: 'semovi-mototaxi',
    redirectUri: 'http://localhost:4200/auth/callback', // TODO: URL pública de producción
    scopes: 'openid profile email',
    endpoints: {
      par:       'https://auth.sandbox.semovioaxaca.gob.mx/oauth/par',
      authorize: 'https://auth.sandbox.semovioaxaca.gob.mx/oauth/authorize',
      token:     'https://auth.sandbox.semovioaxaca.gob.mx/oauth/token',
      userinfo:  'https://auth.sandbox.semovioaxaca.gob.mx/oauth/userinfo',
      revoke:    'https://auth.sandbox.semovioaxaca.gob.mx/oauth/revoke',
    }
  },

  app: {
    name: 'SEMOVI Oaxaca',
    version: '1.0.0',
    description: 'Sistema de Registro SEMOVI Oaxaca'
  }
};
```

> **Nota:** En producción los endpoints **no** llevan el prefijo `/api/` (diferencia con el entorno de desarrollo).

---

## 3. Paso 2 — Crear `auth.config.ts`

**Ruta:** `src/app/core/auth/auth.config.ts`

```typescript
import { environment } from '../../../environments/environment';

export interface AuthConfig {
  serverBaseUrl: string;
  clientId: string;
  audience: string;
  redirectUri: string;
  scopes: string;
  endpoints: {
    par: string;
    authorize: string;
    token: string;
    userinfo: string;
    revoke: string;
  };
  apiBaseUrl: string;
}

export const AUTH_CONFIG: AuthConfig = {
  serverBaseUrl: environment.auth.serverBaseUrl,
  clientId:      environment.auth.clientId,
  audience:      environment.auth.audience,
  redirectUri:   environment.auth.redirectUri,
  scopes:        environment.auth.scopes,
  endpoints:     environment.auth.endpoints,
  apiBaseUrl:    environment.apiUrl,
};
```

---

## 4. Paso 3 — Crear `pkce.util.ts`

**Ruta:** `src/app/core/auth/pkce.util.ts`

```typescript
// ===================== GENERACIÓN SEGURA DE BYTES ALEATORIOS =====================

function randomBytes(length: number): Uint8Array {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return array;
}

function base64UrlEncode(input: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < input.length; i++) {
    binary += String.fromCharCode(input[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// ===================== PKCE =====================

/**
 * Genera un code_verifier aleatorio seguro.
 * RFC 7636: debe ser entre 43 y 128 caracteres base64url.
 */
export function generateCodeVerifier(): string {
  return base64UrlEncode(randomBytes(64));
}

/**
 * Genera el code_challenge S256 a partir del code_verifier.
 * SHA-256(ASCII(code_verifier)) codificado en base64url.
 */
export async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return base64UrlEncode(new Uint8Array(digest));
}

// ===================== STATE Y NONCE =====================

/** Genera un valor de state aleatorio para protección CSRF. */
export function generateState(): string {
  return base64UrlEncode(randomBytes(32));
}

/** Genera un nonce aleatorio para replay protection. */
export function generateNonce(): string {
  return base64UrlEncode(randomBytes(32));
}

// ===================== VALIDACIÓN =====================

/**
 * Compara el state recibido en el callback con el almacenado antes de redirigir.
 * Devuelve false si storedState es null (sesión perdida o manipulada).
 */
export function validateState(received: string, stored: string | null): boolean {
  if (!stored || !received) return false;
  return received === stored;
}
```

---

## 5. Paso 4 — Crear `token.store.ts`

**Ruta:** `src/app/core/auth/token.store.ts`

```typescript
import { Injectable } from '@angular/core';

export interface TokenResponse {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  id_token?: string;
  scope?: string;
}

/**
 * Almacén de tokens en memoria.
 * NUNCA escribe en localStorage, sessionStorage ni cookies.
 * Los datos temporales del flujo PKCE (pkce_code_verifier, oauth_state, oauth_nonce)
 * se guardan en localStorage únicamente durante el flujo de login y se limpian
 * al completarlo o en caso de error.
 */
@Injectable({ providedIn: 'root' })
export class TokenStore {
  private accessToken: string | null = null;
  private tokenType: string = 'Bearer';
  private expiresAt: number = 0;
  private refreshToken: string | null = null;
  private idToken: string | null = null;
  private scope: string | null = null;

  setTokens(response: TokenResponse): void {
    this.accessToken = response.access_token;
    this.tokenType = response.token_type ?? 'Bearer';
    this.expiresAt = response.expires_in
      ? Date.now() + response.expires_in * 1000
      : Date.now() + 3600 * 1000;
    this.refreshToken = response.refresh_token ?? null;
    this.idToken = response.id_token ?? null;
    this.scope = response.scope ?? null;
  }

  getAccessToken(): string | null { return this.accessToken; }
  getTokenType(): string { return this.tokenType; }
  getRefreshToken(): string | null { return this.refreshToken; }
  getIdToken(): string | null { return this.idToken; }
  getScope(): string | null { return this.scope; }

  /** Devuelve true si no hay access_token o si ya caducó. */
  isAccessTokenExpired(): boolean {
    if (!this.accessToken) return true;
    return Date.now() >= this.expiresAt;
  }

  clearTokens(): void {
    this.accessToken = null;
    this.tokenType = 'Bearer';
    this.expiresAt = 0;
    this.refreshToken = null;
    this.idToken = null;
    this.scope = null;
  }
}
```

---

## 6. Paso 5 — Reescribir `auth.service.ts`

**Ruta:** `src/app/core/services/auth.service.ts`

Este servicio es la pieza central. Se reescribe completamente para implementar el flujo OAuth Authorization Code + PKCE con PAR. Las constantes de localStorage usadas durante el flujo son:

```
PKCE_VERIFIER_KEY   = 'pkce_code_verifier'
OAUTH_STATE_KEY     = 'oauth_state'
OAUTH_NONCE_KEY     = 'oauth_nonce'
OAUTH_LOGIN_LOCK_KEY = 'oauth_login_lock'
```

### Cambios conceptuales respecto a la versión anterior

| Antes | Después |
|-------|---------|
| `login(credentials)` — POST usuario/contraseña | `startLogin()` — Inicia flujo PAR + PKCE |
| Tokens en `localStorage` permanentemente | Tokens en memoria (`TokenStore`), sólo temporales en `localStorage` |
| `logout()` retornaba `Observable` | `logout()` es `async Promise<void>` |
| `checkAuthStatus()` | Eliminado; reemplazado por `isAuthenticated()` |
| `requestWithAuth()` | Eliminado; el interceptor inyecta el token |
| Auto-refresh con `setTimeout` | Eliminado (el servidor IAM maneja el ciclo de vida) |

### Fragmento clave — Inicio de sesión con PAR + PKCE

```typescript
// Claves temporales en localStorage durante el flujo OAuth
const PKCE_VERIFIER_KEY   = 'pkce_code_verifier';
const OAUTH_STATE_KEY     = 'oauth_state';
const OAUTH_NONCE_KEY     = 'oauth_nonce';
const OAUTH_LOGIN_LOCK_KEY = 'oauth_login_lock';

async startLogin(): Promise<void> {
  // Evitar reentradas simultáneas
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
    throw new Error('El servidor de autenticación no devolvió request_uri');
  }

  const authorizeUrl = new URL(AUTH_CONFIG.endpoints.authorize);
  authorizeUrl.searchParams.set('client_id',   AUTH_CONFIG.clientId);
  authorizeUrl.searchParams.set('request_uri', parResponse.request_uri);
  authorizeUrl.searchParams.set('audience',    AUTH_CONFIG.audience);

  window.location.href = authorizeUrl.toString();
}
```

### Fragmento clave — Manejo del callback

```typescript
async handleCallback(code: string, state: string): Promise<void> {
  const storedState  = localStorage.getItem(OAUTH_STATE_KEY);
  const codeVerifier = localStorage.getItem(PKCE_VERIFIER_KEY);

  if (!validateState(state, storedState)) {
    this.clearOAuthSession();
    throw new Error('state_mismatch: El parámetro state no coincide. Posible ataque CSRF.');
  }
  if (!codeVerifier) {
    this.clearOAuthSession();
    throw new Error('missing_verifier: No se encontró code_verifier. Reinicia el proceso de login.');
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
```

### Fragmento clave — `fetchUserInfo`

```typescript
async fetchUserInfo(): Promise<void> {
  const token = this.tokenStore.getAccessToken();
  if (!token) return;

  const userInfo = await firstValueFrom(
    this.http.get<any>(AUTH_CONFIG.endpoints.userinfo, {
      headers: { Authorization: `${this.tokenStore.getTokenType()} ${token}` },
    })
  );

  if (userInfo) {
    const serverRole   = userInfo.roles?.[0];
    const serverPerson = userInfo.person;
    const serverArea   = userInfo.area;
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
```

### Fragmento clave — `logout`

```typescript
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
```

### Otros métodos simplificados

```typescript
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
```

### Imports necesarios en `auth.service.ts`

```typescript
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
```

---

## 7. Paso 6 — Reescribir `permission.service.ts`

**Ruta:** `src/app/core/services/permission.service.ts`

El servicio se rediseña para trabajar con un **array plano de strings** devuelto por el auth server (ej. `['vehiculos.crear', 'registro.leer']`) en lugar del objeto `{resource, action}` anterior.

```typescript
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private permissionsSet = new Set<string>();
  private userRole: string = '';

  // ── Carga / limpieza ──────────────────────────────────────────────────────

  /** Carga los permisos tras el login. `permissions` es el array del auth server. */
  loadPermissions(permissions: string[], role: string = ''): void {
    this.permissionsSet = new Set(permissions);
    this.userRole = role;
  }

  /** Limpia permisos al cerrar sesión. */
  clearPermissions(): void {
    this.permissionsSet.clear();
    this.userRole = '';
  }

  // ── Verificación de permisos ──────────────────────────────────────────────

  /** Verifica un permiso exacto: `'registro.crear'`. */
  has(permission: string): boolean {
    return this.permissionsSet.has(permission);
  }

  /** Verifica que el usuario tenga AL MENOS UNO de los permisos indicados. */
  hasAny(permissions: string[]): boolean {
    return permissions.some(p => this.permissionsSet.has(p));
  }

  /**
   * Verifica si el usuario puede escribir sobre un recurso
   * (tiene al menos uno de: {recurso}.crear, .actualizar, .eliminar).
   */
  canWrite(resource: string): boolean {
    return this.hasAny([
      `${resource}.crear`,
      `${resource}.actualizar`,
      `${resource}.eliminar`,
    ]);
  }

  /** Devuelve todos los permisos del usuario como array. */
  getAll(): string[] {
    return [...this.permissionsSet];
  }

  // ── Verificación de roles ─────────────────────────────────────────────────

  hasAnyRole(roles: string[]): Observable<boolean> {
    return of(this.checkAnyRole(roles));
  }

  checkAnyRole(roles: string[]): boolean {
    if (!this.userRole) return false;
    return roles.some(
      r => r === this.userRole || r.toLowerCase() === this.userRole.toLowerCase()
    );
  }

  // ── API legacy (compatibilidad con código existente) ──────────────────────

  hasPermission(resource: string, action: string = 'read'): Observable<boolean> {
    return of(this.has(`${resource}.${action}`));
  }

  hasAnyPermission(permissions: { resource: string; action: string }[]): Observable<boolean> {
    return of(permissions.some(p => this.has(`${p.resource}.${p.action}`)));
  }

  checkPermission(resource: string, action: string = 'read'): boolean {
    return this.has(`${resource}.${action}`);
  }
}
```

---

## 8. Paso 7 — Actualizar `idle-session.service.ts`

**Ruta:** `src/app/core/services/idle-session.service.ts`

Sólo cambiar el método de cierre de sesión en el bloque `handleIdle` (o equivalente):

**Antes:**
```typescript
import { merge, fromEvent, Subscription, timer, firstValueFrom } from 'rxjs';
// ...
try {
  await firstValueFrom(this.auth.logout());
} catch {
  this.auth.clearSession();
}
this.router.navigate(['/login']);
```

**Después:**
```typescript
import { merge, fromEvent, Subscription, timer } from 'rxjs';
// ...
try {
  await this.auth.logout(); // logout ahora es async Promise<void> y ya navega
} catch {
  this.auth.clearSession();
  this.router.navigate(['/login']); // fallback si logout falla
}
```

> `firstValueFrom` ya no es necesario porque `logout()` es ahora `async`.

---

## 9. Paso 8 — Actualizar `auth.guard.ts`

**Ruta:** `src/app/core/guards/auth.guard.ts`

Reemplazar con la versión simplificada que usa `TokenStore` indirectamente vía `AuthService.isAuthenticated()`:

```typescript
import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard que valida que el usuario tenga un access_token vigente en memoria.
 * Si no lo tiene, redirige a /login (que inicia el flujo OAuth automáticamente).
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.parseUrl('/login');
  }

  return true;
};
```

---

## 10. Paso 9 — Crear `permission.guard.ts`

**Ruta:** `src/app/core/guards/permission.guard.ts`

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionService } from '../services/permission.service';

/**
 * Guard de autorización basado en permisos del auth server.
 *
 * Lee `route.data['permissions']` (string[]) y verifica que el usuario tenga
 * AL MENOS UNO de esos permisos (formato: 'recurso.accion').
 *
 * Si la ruta no define `data.permissions`, se permite el acceso sin restricción.
 *
 * Debe aplicarse DESPUÉS de `authGuard`.
 *
 * Ejemplo de uso en rutas:
 * ```ts
 * {
 *   path: 'nuevo-registro',
 *   canActivate: [permissionGuard],
 *   data: { permissions: ['registro.crear', 'registro.actualizar', 'registro.eliminar'] },
 *   loadComponent: ...
 * }
 * ```
 */
export const permissionGuard: CanActivateFn = (route) => {
  const permService = inject(PermissionService);
  const router      = inject(Router);

  const required: string[] = route.data?.['permissions'] ?? [];

  if (required.length === 0) return true; // sin restricción declarada

  if (permService.hasAny(required)) return true;

  router.navigate(['/unauthorized']);
  return false;
};
```

---

## 11. Paso 10 — Actualizar `auth.interceptor.ts`

**Ruta:** `src/app/core/interceptors/auth.interceptor.ts`

Reemplazar completamente con:

```typescript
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
```

---

## 12. Paso 11 — Actualizar `error.interceptor.ts`

**Ruta:** `src/app/core/interceptors/error.interceptor.ts`

El manejo del error `401` ya no redirige a `/login` directamente; llama a `authService.startLogin()` para reiniciar el flujo OAuth. Las llamadas al propio auth server se excluyen:

```typescript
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
```

---

## 13. Paso 12 — Crear `auth-callback.component.ts`

**Ruta:** `src/app/features/auth-callback/auth-callback.component.ts`

Este componente se carga en la ruta `/auth/callback`. El servidor IAM redirige aquí con `?code=...&state=...`.

```typescript
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div class="bg-white rounded-2xl shadow-xl border border-gray-200 p-10 max-w-sm w-full text-center space-y-6">

        <div class="mx-auto h-16 w-16 bg-guinda-600 rounded-2xl flex items-center justify-center shadow-lg">
          <img src="assets/images/icons/Icon_vino.svg" alt="SEMOVI Logo" class="h-10 w-10">
        </div>

        <!-- Estado: procesando -->
        <ng-container *ngIf="isProcessing && !hasError">
          <svg class="animate-spin mx-auto h-10 w-10 text-guinda-600"
               xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
            </path>
          </svg>
          <p class="text-gray-600 text-sm">Verificando sesión…</p>
        </ng-container>

        <!-- Estado: error -->
        <ng-container *ngIf="hasError">
          <div class="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-left">
            <div class="flex items-start space-x-2">
              <svg class="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clip-rule="evenodd"></path>
              </svg>
              <p class="text-sm text-red-700">{{ errorMessage }}</p>
            </div>
          </div>
          <button type="button" (click)="retry()"
            class="w-full py-3 px-4 bg-institucional-guinda text-white font-semibold rounded-xl
                   hover:bg-institucional-guinda-dark transition-all duration-200 shadow-lg">
            Reintentar inicio de sesión
          </button>
        </ng-container>

        <p class="text-xs text-gray-500 pt-2 border-t border-gray-100">
          Registro de Mototaxi · SEMOVI Oaxaca
        </p>
      </div>
    </div>
  `
})
export class AuthCallbackComponent implements OnInit {
  isProcessing = true;
  hasError = false;
  errorMessage = 'Ocurrió un error durante la autenticación.';

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const params          = this.route.snapshot.queryParamMap;
    const code            = params.get('code');
    const state           = params.get('state');
    const oauthError      = params.get('error');
    const errorDescription = params.get('error_description');

    if (oauthError) { this.showError(errorDescription ?? oauthError); return; }
    if (!code)  { this.showError('No se recibió el código de autorización del servidor.'); return; }
    if (!state) { this.showError('No se recibió el parámetro de estado.'); return; }

    this.authService.handleCallback(code, state).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Error al procesar la respuesta del servidor.';
      this.showError(message);
    });
  }

  retry(): void {
    this.authService.startLogin().catch(() => this.router.navigate(['/login']));
  }

  private showError(message: string): void {
    this.isProcessing = false;
    this.hasError = true;
    this.errorMessage = message;
  }
}
```

---

## 14. Paso 13 — Reescribir `login.component.ts`

**Ruta:** `src/app/shared/components/login/login.component.ts`

El componente ya **no tiene formulario**. Al cargarse, auto-redirige al servidor IAM tras 2 segundos. El usuario solo ve un spinner.

```typescript
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '@environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-100 flex items-center justify-center py-6 px-4 sm:px-6 lg:px-8">
      <div class="max-w-md w-full space-y-8">
        <div class="bg-white rounded-2xl shadow-xl border border-gray-200 p-8 sm:p-10">

          <!-- Branding -->
          <div class="text-center">
            <div class="mx-auto h-20 w-20 bg-guinda-600 rounded-2xl flex items-center justify-center shadow-lg mb-6">
              <img src="assets/images/icons/Icon_vino.svg" alt="SEMOVI Logo" class="h-12 w-12">
            </div>
            <h1 class="text-2xl font-bold text-gray-900">Registro de Mototaxi</h1>
            <p class="mt-2 text-gray-600 text-sm">Registro de Transporte Oaxaca · SEMOVI</p>
          </div>

          <!-- Estado: redirigiendo -->
          <div *ngIf="isRedirecting && !hasError" class="space-y-6 text-center">
            <svg class="animate-spin mx-auto h-10 w-10 text-guinda-600"
                 xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
              </path>
            </svg>
            <p class="text-gray-600 text-sm">Redirigiendo al servidor de autenticación…</p>
          </div>

          <!-- Estado: error -->
          <div *ngIf="hasError" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4">
            <p class="text-sm">{{ errorMessage }}</p>
          </div>

          <!-- Botón de inicio de sesión -->
          <div class="mt-4">
            <button type="button" (click)="initiateLogin()"
              [disabled]="isRedirecting && !hasError"
              class="w-full flex justify-center py-4 px-4 rounded-xl text-white font-semibold
                     bg-institucional-guinda hover:bg-institucional-guinda-dark
                     disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all duration-200">
              <svg class="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1">
                </path>
              </svg>
              Iniciar sesión con SEMOVI
            </button>
          </div>

          <!-- Footer -->
          <div class="text-center mt-8 pt-6 border-t border-gray-200">
            <p class="text-xs text-gray-500">
              © {{ currentYear }} SEMOVI Oaxaca · Registro de Mototaxi - <span class="font-semibold">Versión {{ appVersion }}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent implements OnInit, OnDestroy {
  isRedirecting = true;
  hasError = false;
  errorMessage = 'No se pudo conectar con el servidor de autenticación. Intenta de nuevo.';
  currentYear = new Date().getFullYear();
  appVersion = environment.app.version;

  private redirectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
      return;
    }
    // Auto-redirigir al auth server tras 2 segundos
    this.redirectTimer = setTimeout(() => this.initiateLogin(), 2000);
  }

  ngOnDestroy(): void {
    if (this.redirectTimer !== null) clearTimeout(this.redirectTimer);
  }

  initiateLogin(): void {
    this.isRedirecting = true;
    this.hasError = false;
    this.authService.startLogin().catch(() => {
      this.isRedirecting = false;
      this.hasError = true;
    });
  }
}
```

---

## 15. Paso 14 — Actualizar `app.routes.ts`

**Ruta:** `src/app/app.routes.ts`

1. Importar `permissionGuard`.
2. Añadir `canActivate: [permissionGuard]` y `data: { permissions: [...] }` en las rutas protegidas.
3. Añadir la ruta `auth/callback`.

```typescript
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { permissionGuard } from './core/guards/permission.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    // ... layout/wrapper ...
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      {
        path: 'nuevo-registro',
        canActivate: [permissionGuard],
        data: { permissions: ['registro.crear', 'registro.actualizar', 'registro.eliminar'] },
        loadComponent: () => import('./features/registro/nuevo_registro.component').then(m => m.NuevoRegistroComponent)
      },
      {
        path: 'informacion',
        canActivate: [permissionGuard],
        data: { permissions: ['registro.crear', 'registro.actualizar', 'registro.eliminar'] },
        loadComponent: () => import('./features/informacion/informacion.component').then(m => m.InformacionComponent)
      },
    ]
  },
  { path: 'login', loadComponent: () => import('./shared/components/login/login.component').then(m => m.LoginComponent) },
  { path: 'auth/callback', loadComponent: () => import('./features/auth-callback/auth-callback.component').then(m => m.AuthCallbackComponent) },
  // ... rutas de error ...
];
```

---

## 16. Paso 15 — Actualizar `app.component.ts`

**Ruta:** `src/app/app.component.ts`

### Cambio 1 — `routesWithoutLayout`

Añadir `/` y asegurarse de que `'/auth/callback'` esté en la lista:

```typescript
// Antes
private readonly routesWithoutLayout = ['/login', '/404', '/unauthorized', '/auth/callback', '/callback', '/demo-formularios', '/demo-botones'];
private readonly adminRoutes = ['/dashboard', '/tipos-servicio', ...]; // lista explícita

// Después
private readonly routesWithoutLayout = ['/', '/login', '/404', '/unauthorized', '/auth/callback', '/callback', '/demo-formularios', '/demo-botones'];
private readonly publicRoutes = ['/registro/']; // solo verificación QR pública
// Eliminar la propiedad adminRoutes
```

### Cambio 2 — Lógica de `getLayoutTypeFromPath`

```typescript
// Antes
if (isRouteWithoutLayout) { return 'none'; }
const isAdminRoute = this.adminRoutes.some(route => cleanPath.startsWith(route));
if (isAdminRoute) { return 'admin'; }
return 'public'; // por defecto layout público

// Después
if (isRouteWithoutLayout) return 'none';
const isPublicRoute = this.publicRoutes.some(route => cleanPath.startsWith(route));
if (isPublicRoute) return 'public';
return 'admin'; // por defecto layout admin (rutas protegidas)
```

> **Razón del cambio:** Con el IAM, todas las rutas no identificadas explícitamente como públicas son protegidas por `authGuard`, así que el default cambia de `'public'` a `'admin'`.

---

## 17. Paso 16 — Actualizar `sidebar-menu.config.ts`

**Ruta:** `src/app/shared/components/sidebar/sidebar-menu.config.ts`

### Cambio 1 — Añadir propiedad `permissions` a la interfaz `MenuItem`

```typescript
export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  iconType?: 'material' | 'custom';
  route?: string;
  children?: MenuItem[];
  roles?: string[];
  /** Permisos del auth server. El item se muestra si el usuario tiene AL MENOS UNO.
   *  Si está vacío o ausente, el item es visible a todos los usuarios autenticados. */
  permissions?: string[];
  expanded?: boolean;
}
```

### Cambio 2 — Actualizar `SIDEBAR_MENU_CONFIG`

Reemplazar la lista de items; el `dashboard` ya no tiene `roles`, y se añade `nuevo-registro` con `permissions`:

```typescript
export const SIDEBAR_MENU_CONFIG: MenuItem[] = [
  {
    id: 'dashboard',
    label: 'Inicio',
    icon: 'home',
    iconType: 'material',
    route: '/dashboard',
    // Sin restricción — visible a todos los usuarios autenticados
  },
  {
    id: 'nuevo-registro',
    label: 'Nuevo Registro',
    icon: 'note_add',
    iconType: 'material',
    route: '/nuevo-registro',
    permissions: ['registro.crear', 'registro.actualizar', 'registro.eliminar'],
  },
];
```

---

## 18. Paso 17 — Actualizar `sidebar.component.ts`

**Ruta:** `src/app/shared/components/sidebar/sidebar.component.ts`

### Cambio 1 — Método `hasPermission`

```typescript
// Antes
hasPermission(roles?: string[]): boolean {
  if (!roles || roles.length === 0) return true;
  return this.permissionService.checkAnyRole(roles || []);
}

// Después
hasPermission(item: MenuItem): boolean {
  if (item.permissions && item.permissions.length > 0) {
    return this.permissionService.hasAny(item.permissions);
  }
  if (!item.roles || item.roles.length === 0) return true;
  return this.permissionService.checkAnyRole(item.roles);
}
```

### Cambio 2 — Método `hasPermissionForAnyChild`

```typescript
// Antes
hasPermissionForAnyChild(item: MenuItem): boolean {
  if (!item.children || item.children.length === 0) return this.hasPermission(item.roles);
  return item.children.some(child => this.hasPermission(child.roles));
}

// Después
hasPermissionForAnyChild(item: MenuItem): boolean {
  if (!item.children || item.children.length === 0) return this.hasPermission(item);
  return item.children.some(child => this.hasPermission(child));
}
```

### Cambio 3 — Templates HTML del sidebar

En el template, cambiar todas las llamadas a `hasPermission`:

```html
<!-- Antes -->
<div *ngIf="!item.children && hasPermission(item.roles)">
<a *ngIf="hasPermission(child.roles)" ...>

<!-- Después -->
<div *ngIf="!item.children && hasPermission(item)">
<a *ngIf="hasPermission(child)" ...>
```

---

## 19. Paso 18 — Actualizar `header.component.ts`

**Ruta:** `src/app/shared/components/header/header.component.ts`

El campo `role` puede venir como `string[]` desde el auth server. Corregir el método de display:

```typescript
// Antes
const role = this.currentUser?.role;
if (!role || role.trim() === '') { return 'Usuario'; }

// Después
const rawRole = this.currentUser?.role;
const role = Array.isArray(rawRole) ? (rawRole[0] ?? '') : String(rawRole ?? '');
if (!role || role.trim() === '') { return 'Usuario'; }
```

---

## 20. Paso 19 — Actualizar `layout-wrapper.component.ts`

**Ruta:** `src/app/shared/layout/layout-wrapper.component.ts`

### Cambio 1 — z-index del header

```html
<!-- Antes -->
class="z-10 flex-shrink-0"

<!-- Después -->
class="z-30 flex-shrink-0"
```

### Cambio 2 — Sidebar siempre visible en rutas protegidas

```typescript
// Antes
const hideSidebarRoutes = ['/informacion'];

// Después
const hideSidebarRoutes: string[] = []; // actualmente ninguna ruta protegida oculta el sidebar
```

---

## 21. Paso 20 — Actualizar `dashboard.component`

### `dashboard.component.ts`

Inyectar `PermissionService` y exponerlo como propiedad pública:

```typescript
import { PermissionService } from '@/app/core/services/permission.service';

// Dentro de la clase:
readonly perm = inject(PermissionService);
```

### `dashboard.component.html`

Agregar directivas `*ngIf` basadas en permisos a los botones de acción:

```html
<!-- Botón "Agregar Registro" — solo con permiso de crear -->
<div class="flex justify-end" *ngIf="perm.has('registro.crear')">
  <app-institutional-button (buttonClick)="agregarRegistro()" ...></app-institutional-button>
</div>

<!-- Botón "Ver" — solo con permiso de leer -->
<app-institutional-button *ngIf="perm.has('registro.leer')"
  [config]="{ variant: 'info', size: 'small', icon: 'visibility', ... }"
  (buttonClick)="view(item)">
</app-institutional-button>

<!-- Botón "Eliminar" — solo con permiso de eliminar -->
<app-institutional-button *ngIf="perm.has('registro.eliminar')"
  [config]="{ variant: 'danger', size: 'small', icon: 'delete', ... }"
  (buttonClick)="onDelete(item)">
</app-institutional-button>
```

---

## 22. Paso 21 — Actualizar `informacion.component.ts`

**Ruta:** `src/app/features/informacion/informacion.component.ts`

### Cambios principales

1. **Inyectar dependencias adicionales:**
   ```typescript
   import { HttpClient } from "@angular/common/http";
   import { PermissionService } from "@/app/core/services/permission.service";

   // En la clase:
   private http = inject(HttpClient);
   readonly perm = inject(PermissionService);
   private previewBlobUrl: string | null = null;
   private readonly maxDocumentSizeBytes = 5 * 1024 * 1024; // 5MB
   documentosNoDisponibles: Record<string, boolean> = {};
   ```

2. **Previsualización de documentos con Blob** (en lugar de `<iframe src="...">` directo):
   ```typescript
   openDocumentPreview(doc: DocumentoConfig) {
     const archivo = this.getArchivoExistente(doc.key);
     if (!archivo?.pdf) return;

     const finalUrl = this.buildApiFileUrl(archivo.pdf);

     this.http.get(finalUrl, { responseType: "blob" }).subscribe({
       next: (blob) => {
         this.clearDocumentoNoDisponible(doc.key);
         this.revokePreviewBlobUrl();
         this.previewBlobUrl = URL.createObjectURL(blob);
         this.previewDocumentTitle = doc.title;
         this.previewDocumentUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.previewBlobUrl);
       },
       error: () => {
         this.markDocumentoNoDisponible(doc.key);
         this.notificationService.showError("No se pudo abrir el documento", "No fue posible previsualizar el archivo.");
       },
     });
   }

   closeDocumentPreview() {
     this.revokePreviewBlobUrl();
     this.previewDocumentUrl = null;
     this.previewDocumentTitle = "";
   }

   private revokePreviewBlobUrl() {
     if (this.previewBlobUrl) {
       URL.revokeObjectURL(this.previewBlobUrl);
       this.previewBlobUrl = null;
     }
   }

   private buildApiFileUrl(filePath: string): string {
     const cleanBase = environment.apiUrl.replace(/\/+$/, "");
     const cleanPath = filePath.replace(/^\/+/, "");
     return `${cleanBase}/${cleanPath}`;
   }
   ```

3. **Validación de PDF con tamaño máximo** (reemplaza el `alert()` anterior):
   ```typescript
   private validatePdfDocument(file: File): string | null {
     const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
     if (!isPdf) return "Solo se permiten archivos PDF.";
     if (file.size > this.maxDocumentSizeBytes) return "El archivo excede el tamaño máximo permitido de 5MB.";
     return null;
   }
   ```
   Usarlo en los métodos de carga:
   ```typescript
   const validationError = this.validatePdfDocument(file);
   if (validationError) {
     this.notificationService.showError("Archivo inválido", validationError);
     input.value = "";
     return;
   }
   ```

4. **Descarga de archivos** — usar `buildApiFileUrl` en lugar de concatenar `baseUrl + url`:
   ```typescript
   descargarArchivo(url: string | undefined, forceDownload: boolean = false, key?: string) {
     if (!url) return;
     const finalUrl = this.buildApiFileUrl(url);
     // ... lógica de descarga con el finalUrl ...
   }
   ```

5. **Helpers para estado de disponibilidad de documentos:**
   ```typescript
   private markDocumentoNoDisponible(key?: string) {
     if (!key) return;
     this.documentosNoDisponibles[key] = true;
     this.cdr.markForCheck();
   }

   private clearDocumentoNoDisponible(key?: string) {
     if (!key) return;
     if (this.documentosNoDisponibles[key]) {
       delete this.documentosNoDisponibles[key];
       this.cdr.markForCheck();
     }
   }
   ```

---

## 23. Paso 22 — Eliminar `mock-login.helper.ts`

**Ruta:** `src/app/shared/components/login/mock-login.helper.ts`

Eliminar este archivo. Ya no se usa; el login real se hace vía OAuth.

```bash
git rm src/app/shared/components/login/mock-login.helper.ts
```

Si el archivo importa de algún otro lado, buscar y eliminar las referencias:

```bash
grep -r "mock-login.helper" src/
```

---

## 24. Paso 23 — Crear `PERMISOS.md`

Crear en la raíz del repositorio el archivo `PERMISOS.md` con el listado de permisos que devuelve el auth server. Ver el archivo de referencia en la rama `integracion-iam` para el contenido completo. El formato de cada permiso es:

```
{recurso}.{accion}

Ejemplos:
  vehiculos.crear
  vehiculos.leer
  vehiculos.actualizar
  vehiculos.eliminar
  registro.crear
  registro.leer
  registro.actualizar
  registro.eliminar
  choferes.crear
  ...
```

---

## Notas finales

### Flujo OAuth completo (resumen)

```
1. Usuario visita /login
2. LoginComponent llama AuthService.startLogin() automáticamente
3. AuthService genera code_verifier, code_challenge (S256), state, nonce
4. AuthService guarda verifier/state/nonce en localStorage (temporales)
5. AuthService hace POST a /api/oauth/par → recibe request_uri
6. AuthService redirige a /oauth/authorize?client_id=...&request_uri=...
7. Usuario se autentica en el servidor IAM
8. IAM redirige a /auth/callback?code=...&state=...
9. AuthCallbackComponent recibe code y state
10. AuthService.handleCallback() valida state, intercambia code por tokens (POST /api/oauth/token)
11. TokenStore guarda los tokens en MEMORIA (sin localStorage)
12. AuthService.fetchUserInfo() obtiene permisos y datos del usuario
13. PermissionService.loadPermissions() carga los permisos del IAM
14. Router navega a /dashboard
```

### Consideraciones de seguridad

- Los tokens **nunca** se persisten en `localStorage` o `sessionStorage`. Se pierden al recargar la página (esto es intencional para mayor seguridad).
- El `state` CSRF se valida antes de intercambiar el código.
- El `authInterceptor` excluye explícitamente las URLs del auth server para no enviar el token como Authorization Header en las llamadas OAuth.
- El `errorInterceptor` no reintenta el login si el 401 viene del propio auth server.
- El lock temporal (`oauth_login_lock`) en `localStorage` previene múltiples llamadas concurrentes a `startLogin()`.
