import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import type { RegistroCompleto, RegistroPayload } from './registro-completo.model';

/**
 * TEMP-MOCK-REGISTROS
 * Almacén en memoria. Eliminar carpeta `temp-registros-mock` y reemplazar inyecciones
 * por un servicio HTTP (mismos métodos: list, getById, add, update, remove).
 */
@Injectable({ providedIn: 'root' })
export class RegistroMockStoreService {
  private readonly _registros$ = new BehaviorSubject<RegistroCompleto[]>([]);

  /** [TEMP-MOCK-REGISTROS] */
  readonly registros$: Observable<RegistroCompleto[]> = this._registros$.asObservable();

  /** [TEMP-MOCK-REGISTROS] */
  list(): RegistroCompleto[] {
    return this._registros$.getValue();
  }

  /** [TEMP-MOCK-REGISTROS] */
  getById(id: string): RegistroCompleto | undefined {
    return this.list().find((r) => r.id === id);
  }

  /** [TEMP-MOCK-REGISTROS] */
  add(payload: RegistroPayload): string {
    const id = crypto.randomUUID();
    const row: RegistroCompleto = {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
    this._registros$.next([...this.list(), row]);
    return id;
  }

  /** [TEMP-MOCK-REGISTROS] */
  update(id: string, payload: RegistroPayload): boolean {
    const list = this.list();
    const i = list.findIndex((r) => r.id === id);
    if (i < 0) return false;
    const prev = list[i];
    const next: RegistroCompleto = {
      ...payload,
      id: prev.id,
      createdAt: prev.createdAt,
    };
    const copy = [...list];
    copy[i] = next;
    this._registros$.next(copy);
    return true;
  }

  /** [TEMP-MOCK-REGISTROS] */
  remove(id: string): void {
    this._registros$.next(this.list().filter((r) => r.id !== id));
  }

  /** [TEMP-MOCK-REGISTROS] */
  count$(): Observable<number> {
    return this._registros$.pipe(map((r) => r.length));
  }
}
