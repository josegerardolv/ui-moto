import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { permissionGuard } from './core/guards/permission.guard';

export const routes: Routes = [
  // Rutas administrativas (requieren autenticación)
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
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
      {
        path: 'registro/:uuid',
        loadComponent: () => import('./features/verificacion/public-verification.component').then(m => m.PublicVerificationComponent)
      }
    ]
  },

  // Autenticación
  {
    path: 'login',
    loadComponent: () => import('./shared/components/login/login.component').then(m => m.LoginComponent)
  },

  // Callback OAuth
  {
    path: 'auth/callback',
    loadComponent: () => import('./features/auth-callback/auth-callback.component').then(m => m.AuthCallbackComponent)
  },

  // Error pages
  {
    path: 'unauthorized',
    loadComponent: () => import('./shared/components/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
  },
  {
    path: '404',
    loadComponent: () => import('./shared/components/not-found/not-found.component').then(m => m.NotFoundComponent)
  },

  // Wildcard route - debe ir al final
  {
    path: '**',
    redirectTo: '404'
  }
]