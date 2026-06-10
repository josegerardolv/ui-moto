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
