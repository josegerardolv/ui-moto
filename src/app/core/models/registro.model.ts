export interface Direccion {
  calle: string;
  numeroExterior: string;
  numeroInterior?: string;
  codigoPostal: string;
  localidadId?: number;
  colonia: number;
}

export interface Persona {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  curp: string;
  telefono: string;
  email: string;
  direccion: Direccion;
}

export interface Licencia {
  numero_licencia: string;
  tipo_licencia: string;
  fecha_vigencia: string;
}

export interface Chofer {
  persona: Persona;
  licencia?: Licencia[];
}

export interface ArchivoDto {
  nombre: string;
  folio_carpeta: string;
  tipo: string;
}

export interface Organizacion {
  id?: number;
  nombre: string;
  nombre_propietario?: string;
  telefono?: string;
  email?: string;
  direccion: Direccion;
}

export interface Vehiculo {
  placa: {
    placa: string;
  };
  modelo: number;
  numero_serie: string;
  numero_motor: string;
  color: string;
  unicoDueno: boolean;
  sitioId?: number;
  marcaId: number;
}

export interface CreateRegistroDto {
  propietario: {
    nuc: string;
    modalidadId: number;
    persona: Persona;
  };
  vehiculo: Vehiculo;
  choferes: Chofer[];
  archivosDto: ArchivoDto[];
  organizacion: Organizacion;
}
