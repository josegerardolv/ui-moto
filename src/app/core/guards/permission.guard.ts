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
