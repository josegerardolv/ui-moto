/**
 * TEMP-MOCK-REGISTROS
 * Modelo del agregado de registro usado solo en front hasta existir API.
 * Cuando integres backend: mueve estos tipos a tu capa de dominio / DTOs y borra esta carpeta.
 */

export interface RegistroPersona {
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  nuc: string;
  modalidad: string;
  curp: string;
  telefono: string;
  correo: string;
}

export interface RegistroDireccion {
  calle: string;
  numero_exterior: string;
  numero_interior: string;
  colonia: string;
  municipio: string;
  cp: string;
}

export interface RegistroOrganizacion {
  nombre: string;
  nombre_propietario: string;
  telefono: string;
  correo: string;
}

export interface RegistroVehiculo {
  placa: string;
  modelo: string;
  marca: string;
  serie: string;
  numero_motor: string;
  color: string;
  sitio: string;
  unico_dueno: boolean | null;
}

export interface RegistroChofer {
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  curp: string;
  telefono: string;
  correo: string;
  licencia: string;
}

/** Valores de archivo en memoria (mock); la API usará URLs o ids. */
export interface RegistroDocumentos {
  ine: File | string | null;
  concesion: File | string | null;
  curp: File | string | null;
  comprobante: File | string | null;
  factura: File | string | null;
  compra_venta: File | string | null;
  merge: File | string | null;
}

export interface RegistroPayload {
  persona: RegistroPersona;
  direccion: RegistroDireccion;
  organizacion: RegistroOrganizacion;
  vehiculo: RegistroVehiculo;
  choferes: RegistroChofer[];
  documentos: RegistroDocumentos;
}

export interface RegistroCompleto extends RegistroPayload {
  id: string;
  createdAt: string;
}

export function nombrePropietarioCompleto(p: RegistroPersona): string {
  return [p.nombre, p.apellido_paterno, p.apellido_materno].filter(Boolean).join(' ').trim();
}

export function resumenDireccion(d: RegistroDireccion): string {
  const base = `${d.calle || ''} ${d.numero_exterior || ''}`.trim();
  const rest = [d.colonia, d.cp].filter(Boolean).join(', ');
  return [base, rest].filter(Boolean).join(' · ') || '—';
}
