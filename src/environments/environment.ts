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
