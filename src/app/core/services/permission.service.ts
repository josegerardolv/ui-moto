import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private permissionsSet = new Set<string>();
  private userRole: string = '';

  // Carga / limpieza

  /** Carga los permisos tras el login. `permissions` es el array del auth server. */
  loadPermissions(permissions: string[], role: string = ''): void {
    this.permissionsSet = new Set(permissions);
    this.userRole = role;
  }

  /** Limpia permisos al cerrar sesion. */
  clearPermissions(): void {
    this.permissionsSet.clear();
    this.userRole = '';
  }

  // Verificacion de permisos

  /** Verifica un permiso exacto: 'registro.crear'. */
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

  // Verificacion de roles

  hasAnyRole(roles: string[]): Observable<boolean> {
    return of(this.checkAnyRole(roles));
  }

  checkAnyRole(roles: string[]): boolean {
    if (!this.userRole) return false;
    return roles.some(
      r => r === this.userRole || r.toLowerCase() === this.userRole.toLowerCase()
    );
  }

  // API legacy (compatibilidad con codigo existente)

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
