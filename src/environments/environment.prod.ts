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
