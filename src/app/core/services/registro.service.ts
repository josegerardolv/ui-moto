import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from "@environments/environment";
import { CreateRegistroDto } from "../models/registro.model";

@Injectable({
  providedIn: "root",
})
export class RegistroService {
  private readonly apiUrl = `${environment.apiUrl}/registro`;

  constructor(private http: HttpClient) { }

  validarUnicidadVehiculo(payload: { placa?: string; numero_serie?: string; numero_motor?: string; vehiculoId?: number; }): Observable<any> {
    return this.http.post(`${this.apiUrl}/vehiculo/validar-unicidad`, payload, {
      headers: { 'X-Silent-Error': 'true' }
    });
  }

  /**
   * Crea un nuevo registro en el servidor incluyendo archivos adjuntos
   */
  create(registro: CreateRegistroDto, archivos: File[]): Observable<any> {
    const formData = new FormData();

    // Agregamos los archivos físicos
    archivos.forEach((file) => {
      formData.append("archivos", file);
    });


    this.appendRecursive(formData, registro);

    return this.http.post(this.apiUrl, formData);
  }
  /**
   * Crea un nuevo registro de vehículo para un propietario existente
   */
  createVehiculo(registro: any, archivos: File[]): Observable<any> {
    const formData = new FormData();

    archivos.forEach((file) => {
      formData.append("archivos", file);
    });

    this.appendRecursive(formData, registro);

    return this.http.post(`${this.apiUrl}/vehiculo`, formData);
  }

  /**
   * Función auxiliar para añadir objetos anidados a FormData
   */
  private appendRecursive(formData: FormData, data: any, rootKey?: string) {
    if (data instanceof File) {
      // Los archivos ya se manejaron o se manejan aquí si son parte del DTO
      return;
    }

    if (data && typeof data === "object" && !(data instanceof Date)) {
      Object.keys(data).forEach((key) => {
        const fullKey = rootKey ? `${rootKey}[${key}]` : key;
        this.appendRecursive(formData, data[key], fullKey);
      });
    } else {
      const value = data === null ? "" : data;
      formData.append(rootKey!, value);
    }
  }

  // Obtiene todos los registros con paginación
  getAll(page: number = 1, limit: number = 10): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}?page=${page}&limit=${limit}`);
  }

  // Busca registros por nombre de propietario con paginación activa
  search(
    nombre: string,
    page: number = 1,
    limit: number = 10,
  ): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/propietario/${nombre}?page=${page}&limit=${limit}`,
    );
  }

  /**
   * Obtiene un registro por ID
   */
  getById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  // Verifica un registro de forma pública mediante su UUID
  verifyPublic(uuid: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/public/verify/${uuid}`);
  }

  // Consulta un vehículo por UUID (Endpoint público de verificación)
  getVehiculoBySerie(uuid: string): Observable<any> {
    const url = `${environment.apiUrl}/vehiculos/uuid/${uuid}`;
    return this.http.get<any>(url);
  }

  // Motodo para modificar un registro existente
  updateRegistro(
    id: number,
    payload: any,
    documentosPendientes?: Record<
      string,
      { file: File; status: "nuevo" | "reemplazado"; message: string }
    >,
  ): Observable<any> {
    const formData = new FormData();

    formData.append("payload", JSON.stringify(payload));

    Object.entries(documentosPendientes || {}).forEach(([key, value]) => {
      formData.append(`documentos.${key}`, value.file, value.file.name);
    });

    return this.http.patch(`${this.apiUrl}/${id}`, formData);
  }


  //* Eliminar un registro de forma lógica por su ID
  deleteRegistro(id: string | number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}

