import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { catchError, Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PersonaService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/persona`;

  findByCurp(curp: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/curp/${curp}`, { headers: { 'X-Silent-Error': 'true' } }).pipe(
      catchError(err => throwError(() => err))
    );
  }

  findPropietarioByCurp(curp: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/curp/${curp}`, { headers: { 'X-Silent-Error': 'true' } }).pipe(
      catchError(err => throwError(() => err))
    );
  }
}
