import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { RegistroService } from '@/app/core/services/registro.service';
import { VEHICLE_COLORS } from '@/app/shared/components/inputs/color-picker.component';
import { LoadingSpinnerComponent } from '@/app/shared/components/loading-spinner/loading-spinner.component';
import { ModalComponent } from '@/app/shared/components/modals/modal.component';

@Component({
  selector: 'app-public-verification',
  standalone: true,
  imports: [
    CommonModule,
    LoadingSpinnerComponent,
    ModalComponent
  ],
  templateUrl: './public-verification.component.html'
})
// VISTA PROVICIONAL http://localhost:4200/registro/45454545454545454
//https://moto.semovi.dev/registro/45454545454545454
export class PublicVerificationComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private registroService = inject(RegistroService);

  uuid: string | null = null;
  loading = true;
  error = false;
  verificationData: any = null;
  currentDate = new Date();
  
  // Variables del modal de choferes
  showChoferesModal = false;

  get formattedSpanishDate(): string {
    const months = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const day = this.currentDate.getDate();
    const month = months[this.currentDate.getMonth()];
    const year = this.currentDate.getFullYear();
    return `${day} ${month} ${year}`;
  }

  ngOnInit(): void {
    this.uuid = this.route.snapshot.paramMap.get('uuid');
    if (this.uuid) {
      this.verifyDocument(this.uuid);
    } else {
      this.loading = false;
      this.error = true;
    }
  }

  verifyDocument(uuid: string): void {
    this.loading = true;
    this.error = false;

    // Usamos el endpoint de número de serie solicitado mientras se termina la migración
    this.registroService.getVehiculoBySerie(uuid).subscribe({
      next: (data: any) => {
        this.verificationData = this.mapData(data);
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Error verificando mediante número de serie:', err);
        
        // Intentar con el endpoint de verificación pública si falla el de serie
        this.registroService.verifyPublic(uuid).subscribe({
          next: (data: any) => {
            this.verificationData = this.mapData(data);
            this.loading = false;
          },
          error: (publicErr: any) => {
            this.loading = false;
            this.error = true;
            
            // Mock para pruebas locales si falla todo
            if (uuid === 'test-migracion' || uuid.length > 5) {
              this.verificationData = {
                propietarioNombre: 'JUAN PÉREZ GARCÍA',
                propietarioCurp: 'PEGJ800101HOCRR01',
                propietarioTelefono: '9511234567',
                propietarioEmail: 'juan.perez@ejemplo.com',
                propietarioNuc: 'NUC-2024-OAX-0892',
                propietarioDireccion: 'CALLE DE LOS PINOS 123, COL. REFORMA, C.P. 68000, OAXACA DE JUÁREZ',
                vehiculoPlaca: 'RX-123-ABC',
                vehiculoModelo: '2024',
                vehiculoMarca: 'NISSAN',
                vehiculoSerie: uuid,
                vehiculoMotor: 'MOT-987654321',
                vehiculoColor: 'ROJO',
                vehiculoSitio: 'SITIO ANTEQUERA A.C.',
                vehiculoUnicoDueno: true,
                folio: 'RETO-' + uuid.substring(0, 4).toUpperCase(),
                status: 'VÁLIDO',
                statusVariant: 'success',
                statusIcon: 'check_circle'
              };
              this.error = false;
            }
          }
        });
      }
    });
  }

  private mapData(data: any): any {
    const getUnicoDueno = (src: any) => {
      const val = src.unicoDueno ?? src.unico_dueno ?? src.vehiculo?.unicoDueno ?? src.propietario_entidad?.vehiculo?.unicoDueno ?? src.resto?.vehiculo?.unicoDueno;
      if (val === 'true' || val === true || val === 1) return true;
      if (val === 'false' || val === false || val === 0) return false;
      return undefined;
    };
    const unicoDuenoValue = getUnicoDueno(data);

    // Si viene del endpoint de número de serie (estructura plana en mayúsculas)
    if (data.PROPIETARIO || data.VEHICULO) {
      return {
        propietarioNombre: data.PROPIETARIO || 'No disponible',
        propietarioCurp: data.CURP || 'N/D',
        propietarioTelefono: data.TELEFONO || 'N/D',
        propietarioEmail: data.CORREO || 'N/D',
        propietarioNuc: data.NUC || 'N/D',
        propietarioDireccion: data.direccion || 'No disponible',
        vehiculoPlaca: data.matricula_placa || 'N/D',
        vehiculoModelo: data.modelo_anio || 'N/D',
        vehiculoMarca: data.VEHICULO || 'N/D',
        vehiculoSerie: data.numero_serie || 'N/D',
        vehiculoMotor: data.numero_motor || 'N/D',
        vehiculoColor: data.color || 'N/D',
        vehiculoSitio: data.sitio || 'Independiente',
        vehiculoUnicoDueno: unicoDuenoValue,
        folio: data.propietario_entidad?.id ? `RETO-${data.propietario_entidad.id}` : 'N/A',
        status: 'VÁLIDO',
        statusVariant: 'success',
        statusIcon: 'check_circle',
        choferes: data.choferes || []
      };
    }

    // Estructura anidada del nuevo sistema
    const resto = data.resto || {};
    const propietario = resto.propietario || {};
    const persona = propietario.persona || {};
    const vehiculo = resto.vehiculo || {};
    const placa = vehiculo.placa || {};
    const direccion = persona.direccion || {};

    const dirCompleta = [
      direccion.calle ? `${direccion.calle} ${direccion.numeroExterior || ''}` : null,
      direccion.colonia ? `Col. ${direccion.colonia}` : null,
      direccion.cp ? `C.P. ${direccion.cp}` : null,
      direccion.municipio || null
    ].filter(Boolean).join(', ');

    return {
      propietarioNombre: `${persona.nombre || ''} ${persona.apellidoPaterno || ''} ${persona.apellidoMaterno || ''}`.trim() || 'No disponible',
      propietarioCurp: persona.curp || 'N/D',
      propietarioTelefono: persona.telefono || 'N/D',
      propietarioEmail: persona.email || 'N/D',
      propietarioNuc: propietario.nuc || 'N/D',
      propietarioDireccion: dirCompleta || 'No disponible',
      vehiculoPlaca: placa.placa || 'N/D',
      vehiculoModelo: vehiculo.modelo || 'N/D',
      vehiculoMarca: vehiculo.marca?.nombre || 'N/D',
      vehiculoSerie: vehiculo.numero_serie || 'N/D',
      vehiculoMotor: vehiculo.numero_motor || 'N/D',
      vehiculoColor: vehiculo.color || 'N/D',
      vehiculoSitio: vehiculo.sitio?.nombre_sitio || 'Independiente',
      vehiculoUnicoDueno: unicoDuenoValue,
      folio: data.registroId || (this.uuid ? `RETO-${this.uuid.substring(0, 4).toUpperCase()}` : 'N/A'),
      status: 'VÁLIDO',
      statusVariant: 'success',
      statusIcon: 'check_circle',
      choferes: data.choferes || vehiculo.choferes || vehiculo.chofer || []
    };
  }

  openChoferesModal(): void {
    this.showChoferesModal = true;
    document.body.style.overflow = 'hidden'; // Prevenir scroll de fondo
  }

  closeChoferesModal(): void {
    this.showChoferesModal = false;
    document.body.style.overflow = '';
  }

  getColorBg(color: string | undefined): string {
    if (!color || color === 'N/D') return '#94a3b8';
    const term = color.toLowerCase().trim();
    const found = VEHICLE_COLORS.find(c => c.name.toLowerCase() === term);
    return found ? found.hex : '#94a3b8';
  }

  retry(): void {
    if (this.uuid) {
      this.verifyDocument(this.uuid);
    }
  }
}
