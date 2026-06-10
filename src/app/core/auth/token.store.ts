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
