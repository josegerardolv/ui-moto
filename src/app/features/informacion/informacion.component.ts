import { Component, OnInit, inject, ChangeDetectorRef, ViewChild } from "@angular/core";
import { CommonModule, Location } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { environment } from "@/environments/environment";
import { Router } from "@angular/router";
import { InstitutionalCardComponent } from "../../shared/components/institutional-card/institutional-card.component";
import { InstitutionalButtonComponent } from "../../shared/components/buttons/institutional-button.component";
import { RegistroMockStoreService } from "../../core/temp-registros-mock/registro-mock.store";
import { SelectSearchComponent } from "@/app/shared/components/inputs/select-search.component";
import { VEHICLE_COLORS, ColorPickerComponent } from "@/app/shared/components/inputs/color-picker.component";
import { PermissionService } from "@/app/core/services/permission.service";
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  FormsModule,
  Validators,
} from "@angular/forms";
import { InputEnhancedComponent } from "@/app/shared/components/inputs/input-enhanced.component";
import { SelectDataService } from "@/app/core/services/select-data.service";
import { SelectComponent } from "@/app/shared/components/inputs/select.component";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { RegistroService } from "@/app/core/services/registro.service";
import { NotificationService } from "@/app/core/services/notification.service";
import { switchMap } from "rxjs";
import * as QRCode from 'qrcode';
import { ModalComponent, ModalConfig } from "@/app/shared/components/modals/modal.component";
import { GalleryModalComponent } from "@/app/shared/components/modals/gallery-modal.component";

@Component({
  selector: "app-informacion",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    InstitutionalCardComponent,
    InstitutionalButtonComponent,
    SelectSearchComponent,
    InputEnhancedComponent,
    SelectComponent,
    ColorPickerComponent,
    ModalComponent,
    GalleryModalComponent,
  ],
  templateUrl: "./informacion.component.html",
})
export class InformacionComponent implements OnInit {
  @ViewChild(GalleryModalComponent) galleryModal!: GalleryModalComponent;
  @ViewChild('modalAviso') modalAviso!: ModalComponent;
  @ViewChild('modalConflict') modalConflict!: ModalComponent;

  conflictData: any = null;
  @ViewChild('modalErrorUuid') modalErrorUuid!: ModalComponent;

  data: any;
  originalBackup: any;
  editData: any;
  activeTab: string = "direccion";
  isEditing: boolean = false;
  showMigradoModal: boolean = false;

  qrDataUrl: string | null = null;
  showQrModal: boolean = false;
  qrModalConfig: ModalConfig = {
    title: 'Código QR Institucional',
    subtitle: 'Escanea para acceder a la vista pública',
    size: 'sm'
  };

  migradoModalConfig: ModalConfig = {
    title: 'Edición Bloqueada',
    size: 'md'
  };

  private registroService = inject(RegistroService);
  private notificationService = inject(NotificationService);
  private http = inject(HttpClient);
  readonly perm = inject(PermissionService);
  private previewBlobUrl: string | null = null;
  private readonly maxDocumentSizeBytes = 5 * 1024 * 1024; // 5MB
  documentosNoDisponibles: Record<string, boolean> = {};
  tabs = [
    { id: "direccion", label: "Dirección", icon: "signpost" },
    { id: "organizacion", label: "Organización", icon: "domain" },
    { id: "vehiculo", label: "Vehículo", icon: "directions_car", hasCount: true, countKey: 'vehiculos' },
    { id: "choferes", label: "Choferes", icon: "badge", hasCount: true, countKey: 'choferes' },
    { id: "documentos", label: "Documentos", icon: "file_present", hasCount: true, countKey: 'documentos' },
  ];

  curpRegex =
    /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/i;
  emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  phoneRegex = /^\d{10}$/;
  cpRegex = /^[0-9]{5}$/;
  modelRegex = /^\d{4}$/;

  private registroMockStore = inject(RegistroMockStoreService);
  private selectDataService = inject(SelectDataService);

  // =========================
  // PROPIETARIO
  // =========================
  propietarioEditForm!: ReturnType<FormBuilder["group"]>;
  propietarioFormValues: any = {};
  private propietarioEditReady = false;

  // =========================
  // DIRECCIÓN
  // =========================
  direccionEditForm!: ReturnType<FormBuilder["group"]>;
  direccionFormValues: any = {};
  direccionEditReady = false;

  selectedCpId: number | null = null;
  selectedCpText = "";

  localidadesOptions: { value: number; label: string }[] = [];
  coloniasOptions: { value: number; label: string }[] = [];

  direccionPreview = {
    localidad: "",
    municipio: "",
    distrito: "",
    region: "",
    colonia: "",
  };

  // =========================
  // ORGANIZACIÓN
  // =========================
  organizacionEditForm!: ReturnType<FormBuilder["group"]>;
  organizacionFormValues: any = {};
  organizacionEditReady = false;

  // =========================
  // VEHÍCULO
  // =========================
  vehiculoEditForm!: ReturnType<FormBuilder["group"]>;
  vehiculoFormValues: any = {};
  vehiculoEditReady = false;
  selectedVehiculo: any = null;       // vehículo actualmente seleccionado para ver su detalle
  archivosVehiculo: any[] = [];       // archivos propios del vehículo seleccionado (FACTURA / COMPRA_VENTA)

  // =========================
  // CHOFERES
  // =========================
  choferesEditReady = false;
  choferesEditData: any[] = [];
  private choferTempIdCounter = 0;

  // =========================
  // DOCUMENTOS
  // =========================
  private cdr = inject(ChangeDetectorRef);
  previewDocumentUrl: SafeResourceUrl | null = null;
  previewDocumentTitle = "";

  documentosRequeridos = [
    { key: "ine", title: "Identificación Oficial (INE)", icon: "badge" },
    { key: "concesion", title: "Concesión", icon: "contract" },
    { key: "curp", title: "CURP", icon: "id_card" },
    { key: "comprobante", title: "Comprobante de Domicilio", icon: "home_pin" },
  ];

  documentosVehiculo = [
    { key: "factura", title: "Factura", icon: "receipt_long" },
    {
      key: "compra_venta",
      title: "Comprobante de Compra - Venta",
      icon: "swap_horiz",
    },
  ];

  documentosPendientes: Record<
    string,
    {
      file: File;
      status: "nuevo" | "reemplazado";
      message: string;
    }
  > = {};

  // =========================
  // VALIDACIONES
  // =========================
  validationMap: Record<string, any> = {
    nombre: {
      required: true,
      minLength: 2,
      onlyLetters: true,
      messages: {
        required: "El nombre es obligatorio",
        minlength: "Debe tener al menos 2 caracteres",
        onlyLetters: "El nombre solo puede contener letras y espacios.",
      },
    },
    apellidoPaterno: {
      required: true,
      minLength: 2,
      onlyLetters: true,
      messages: {
        required: "El apellido paterno es obligatorio",
        minlength: "Debe tener al menos 2 caracteres",
        onlyLetters:
          "El apellido paterno solo puede contener letras y espacios.",
      },
    },
    apellidoMaterno: {
      minLength: 2,
      onlyLetters: true,
      messages: {
        minlength: "Debe tener al menos 2 caracteres",
        onlyLetters:
          "El apellido materno solo puede contener letras y espacios.",
      },
    },
    nuc: {},
    modalidad: {
      required: true,
      messages: {
        required: "La modalidad es obligatoria",
      },
    },
    curp: {
      required: true,
      minLength: 18,
      maxLength: 18,
      curp: true,
      messages: {
        required: "El CURP es obligatorio",
        minlength: "El CURP debe tener 18 caracteres",
        maxlength: "El CURP debe tener 18 caracteres",
        pattern: "El formato del CURP es inválido",
        curp: "El formato del CURP es inválido",
      },
    },
    telefono: {
      required: true,
      minLength: 10,
      maxLength: 10,
      onlyNumbers: true,
      phone: true,
      messages: {
        required: "El teléfono es obligatorio",
        minlength: "Debe tener 10 dígitos",
        maxlength: "Debe tener 10 dígitos",
        pattern: "Solo se permiten números",
        onlyNumbers: "Solo se permiten números",
        phone: "El teléfono no es válido",
      },
    },
    correo: {
      required: true,
      email: true,
      messages: {
        required: "El correo es obligatorio",
        pattern: "El correo electrónico no es válido",
        email: "El correo electrónico no es válido",
      },
    },
    calle: {
      required: true,
      messages: { required: "La calle es obligatoria" },
    },
    numeroExterior: {
      required: true,
      messages: { required: "El número exterior es obligatorio" },
    },
    numeroInterior: {},
    cp: {
      postalCode: true,
      messages: {
        required: "El código postal es obligatorio",
        postalCode: "Código postal inválido",
      },
    },
    localidadId: {
      messages: { required: "La localidad es obligatoria" },
    },
    colonia: {
      messages: { required: "La colonia es obligatoria" },
    },
    organizacionId: {
      required: true,
      messages: { required: "La organización es obligatoria" },
    },
    nombre_propietario: {},
    telefonoOrganizacion: {
      required: true,
      minLength: 10,
      maxLength: 10,
      onlyNumbers: true,
      phone: true,
      messages: {
        pattern: "Solo se permiten números",
        onlyNumbers: "Solo se permiten números",
        required: "El teléfono es obligatorio",
        minlength: "Debe tener 10 dígitos",
        maxlength: "Debe tener 10 dígitos",
        phone: "El teléfono no es válido",
      },
    },
    emailOrganizacion: {
      email: true,
      messages: {
        pattern: "El correo electrónico no es válido",
        email: "El correo electrónico no es válido",
      },
    },
    placa: {
      required: true,
      minLength: 6,
      maxLength: 6,
      pattern: /^[1-9][Pp](?!000)\d{3}[MmNn]$/i,
      messages: {
        required: "La placa es obligatoria",
        minlength: "La placa debe tener exactamente 6 caracteres",
        maxlength: "La placa debe tener exactamente 6 caracteres",
        pattern: "Formato inválido. Ej: 1P001M (1-9, P, 001-999, M/N)",
      },
    },
    marcaId: {
      required: true,
      messages: { required: "La marca es obligatoria" },
    },
    modeloVehiculo: {
      required: true,
      messages: { required: "El modelo es obligatorio" },
    },
    modelo: {
      required: true,
      messages: { required: "El modelo es obligatorio" },
    },
    numero_serie: {
      required: true,
      minLength: 17,
      maxLength: 17,
      pattern:
        /^[1-9A-HJ-NPR-Z]{3}[A-HJ-NPR-Z0-9]{5}[0-9X][A-HJ-NPR-Z0-9][A-HJ-NPR-Z0-9][0-9]{6}$/i,
      messages: {
        required: "El número de serie es obligatorio",
        minlength: "El número de serie (VIN) debe tener 17 caracteres",
        maxlength: "El número de serie (VIN) debe tener 17 caracteres",
        pattern: "Formato VIN inválido (solo letras y números, sin I, O, Q)",
      },
    },
    numero_motor: {
      required: true,
      messages: { required: "El número de motor es obligatorio" },
    },
    colorVehiculo: {
      required: true,
      messages: { required: "El color es obligatorio" },
    },
    color: {
      required: true,
      messages: { required: "El color es obligatorio" },
    },
    unicoDueno: {
      required: true,
      messages: { required: "El estado de propiedad es obligatorio" },
    },
    sitioId: {},
  };

  constructor(
    private router: Router,
    private location: Location,
    private fb: FormBuilder,
    private sanitizer: DomSanitizer,
  ) {}

  ngOnInit() {
    this.data = history.state?.data;

    // console.log(this.data);

    if (!this.data) {
      this.router.navigate(["/dashboard"]);
      return;
    }

    this.editData = structuredClone(this.data);
    // Si data.vehiculos tiene múltiples, dejamos selectedVehiculo en null para mostrar tarjetas.
    // Si solo hay un vehículo (data.vehiculo), lo seleccionamos directamente.
    const vehiculos = Array.isArray(this.data?.vehiculos) ? this.data.vehiculos : null;
    this.selectedVehiculo = (vehiculos && vehiculos.length > 1) ? null : (this.data?.vehiculo || null);
    // Inicializar archivos del vehículo seleccionado
    this.archivosVehiculo = this.selectedVehiculo?.archivos || [];

    this.propietarioEditForm = this.fb.group({
      nombre: ["", Validators.required],
      apellidoPaterno: ["", Validators.required],
      apellidoMaterno: [""],
      nuc: [""],
      modalidad: [17, Validators.required],
      curp: [
        "",
        [
          Validators.required,
          Validators.minLength(18),
          Validators.maxLength(18),
          Validators.pattern(this.curpRegex),
        ],
      ],
      telefono: [
        "",
        [
          Validators.required,
          Validators.minLength(10),
          Validators.maxLength(10),
          Validators.pattern(this.phoneRegex),
        ],
      ],
      correo: ["", [Validators.required, Validators.pattern(this.emailRegex)]],
    });

    this.propietarioEditForm.get("curp")?.valueChanges.subscribe((val) => {
      if (typeof val === "string" && val !== val.toUpperCase()) {
        this.propietarioEditForm
          .get("curp")
          ?.setValue(val.toUpperCase(), { emitEvent: false });
      }
    });

    this.direccionEditForm = this.fb.group({
      calle: ["", Validators.required],
      numeroExterior: ["", Validators.required],
      numeroInterior: [""],
      cp: [""],
      localidadId: [""],
      colonia: [""],
      municipio: [""],
      distrito: [""],
    });

    this.organizacionEditForm = this.fb.group({
      organizacionId: ["", Validators.required],
      nombre_propietario: [""],
      telefono: [
        "",
        [
          Validators.required,
          Validators.minLength(10),
          Validators.maxLength(10),
          Validators.pattern(this.phoneRegex),
        ],
      ],
      email: ["", [Validators.pattern(this.emailRegex)]],
    });

    this.vehiculoEditForm = this.fb.group({
      placa: [
        "",
        [
          Validators.required,
          Validators.minLength(6),
          Validators.maxLength(6),
          Validators.pattern(/^[1-9][Pp](?!000)\d{3}[MmNn]$/i),
        ],
      ],
      marcaId: ["", Validators.required],
      modelo: ["", Validators.required],
      numero_serie: [
        "",
        [
          Validators.required,
          Validators.pattern(
            /^[1-9A-HJ-NPR-Z]{3}[A-HJ-NPR-Z0-9]{5}[0-9X][A-HJ-NPR-Z0-9][A-HJ-NPR-Z0-9][0-9]{6}$/i,
          ),
        ],
      ],
      numero_motor: ["", Validators.required],
      color: ["", Validators.required],
      unicoDueno: [null, Validators.required],
      sitioId: [null],
    });

    this.vehiculoEditForm.get("numero_serie")?.valueChanges.subscribe((val) => {
      if (typeof val === "string" && val !== val.toUpperCase()) {
        this.vehiculoEditForm
          .get("numero_serie")
          ?.setValue(val.toUpperCase(), { emitEvent: false });
      }
    });

    this.vehiculoEditForm.get("placa")?.valueChanges.subscribe((val) => {
      if (typeof val === "string" && val !== val.toUpperCase()) {
        this.vehiculoEditForm
          .get("placa")
          ?.setValue(val.toUpperCase(), { emitEvent: false });
      }
    });

    this.vehiculoEditForm.get("unicoDueno")?.valueChanges.subscribe((val) => {
      if (val === true || String(val) === 'true') {
        if (this.documentosPendientes["compra_venta"]) {
          delete this.documentosPendientes["compra_venta"];
        }
      }
    });
  }

  archivoEtiqueta(val: unknown): string {
    if (val instanceof File) return val.name;
    if (typeof val === "string" && val.trim()) return val;
    return "No cargado";
  }

  getTabClass(tabId: string): string {
    const baseClass =
      "px-3 sm:px-4 py-2.5 rounded-xl font-bold text-[0.78rem] sm:text-[0.86rem] transition-all flex items-center gap-2 outline-none border";
    const activeClass =
      "border-institucional-primario bg-institucional-primario text-white shadow-sm";
    const inactiveClass =
      "border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:border-institucional-primario/40 hover:bg-slate-50";
    return `${baseClass} ${this.activeTab === tabId ? activeClass : inactiveClass}`;
  }

  getPropietarioNombre(): string {
    const persona = this.data?.persona;
    const partes = [
      persona?.nombre,
      persona?.apellidoPaterno,
      persona?.apellidoMaterno,
    ].filter(Boolean);

    return partes.length ? partes.join(" ") : "Sin nombre";
  }

  getOrganizacionNombre(): string {
    return this.data?.organizacion?.nombre || "Independiente";
  }

  getPlacaPrincipal(): string {
    const vehiculo = this.selectedVehiculo || this.data?.vehiculo || this.getVehiculos()[0];
    return vehiculo?.placas?.[0]?.placa || "Sin placa";
  }

  getTotalChoferes(): number {
    return this.getTabCount("choferes");
  }

  getDocumentosCargados(): number {
    const propietarios = this.documentosRequeridos.filter((doc) => this.hasDocumento(doc.key)).length;
    const vehiculo = this.documentosVehiculo.filter((doc) => this.hasDocumento(doc.key)).length;
    return propietarios + vehiculo;
  }

  getDocumentosTotales(): number {
    return this.documentosRequeridos.length + this.documentosVehiculo.length;
  }

  getDocumentosProgress(): number {
    const total = this.getDocumentosTotales();
    if (!total) return 0;
    return Math.round((this.getDocumentosCargados() / total) * 100);
  }

  getResumenDireccion(): string {
    const direccion = this.getDireccion();
    const calle = direccion?.calle || "Sin calle";
    const exterior = direccion?.numero_exterior || direccion?.numeroExterior || "S/N";
    const colonia = direccion?.colonia || "Sin colonia";
    const municipio = direccion?.municipio || "Sin municipio";
    return `${calle} #${exterior}, ${colonia}, ${municipio}`;
  }

  getDireccion(): any {
    return (
      this.data?.direccion ||
      this.data?.persona?.direccion ||
      this.data?.organizacion?.direccion ||
      {}
    );
  }

  isFieldInvalid(control: any): boolean {
    return control?.invalid && (control?.dirty || control?.touched);
  }

  showError(control: any, errorType: string): boolean {
    return control?.errors?.[errorType] && (control?.dirty || control?.touched);
  }

  getUnicoDuenoLabel(): string {
    const val = this.data?.vehiculo?.unicoDueno;
    return val === true ? "Sí" : val === false ? "No" : "N/D";
  }

  getUnicoDuenoBadgeClass(): string {
    return this.data?.vehiculo?.unicoDueno
      ? "institutional-badge-success"
      : "institutional-badge-light";
  }

  getPropietarioControl(name: string): FormControl<any> {
    return this.propietarioEditForm.controls[
      name as keyof typeof this.propietarioEditForm.controls
    ] as FormControl<any>;
  }

  getDireccionControl(name: string): FormControl<any> {
    return this.direccionEditForm.controls[
      name as keyof typeof this.direccionEditForm.controls
    ] as FormControl<any>;
  }

  goBack() {
    this.location.back();
  }

  print() {
    window.print();
  }

  openEdit() {
    if (this.data?.persona?.esMigrado) {
      this.showMigradoModal = true;
      return;
    }

    this.originalBackup = structuredClone(this.data);
    this.editData = structuredClone(this.data);

    this.propietarioEditReady = false;
    this.direccionEditReady = false;
    this.organizacionEditReady = false;
    this.vehiculoEditReady = false;
    this.choferesEditReady = false;

    const direccion = this.getDireccion();

    // ========= PROPIETARIO =========
    this.propietarioFormValues = {
      nombre: this.data?.persona?.nombre ?? "",
      apellidoPaterno: this.data?.persona?.apellidoPaterno ?? "",
      apellidoMaterno: this.data?.persona?.apellidoMaterno ?? "",
      nuc: this.data?.nuc ?? "",
      modalidad: this.data?.persona?.modalidadId ?? 17,
      curp: this.data?.persona?.curp ?? "",
      telefono: String(this.data?.persona?.telefono ?? ""),
      correo: this.data?.persona?.email ?? "",
    };

    this.propietarioEditForm.patchValue(this.propietarioFormValues, {
      emitEvent: false,
    });

    // ========= DIRECCIÓN =========
    // El GET /registro/:id regresa el CP como texto (ej. "71300").
    // Para edición no dependemos del id del código postal, salvo cuando el usuario selecciona uno nuevo.
    this.cpFueModificado = false;

    this.selectedCpId = direccion?.codigoPostalId ?? direccion?.cpId ?? null;
    this.selectedCpText = direccion?.cp ?? "";

    this.direccionFormValues = {
      calle: direccion?.calle ?? "",
      numeroExterior:
        direccion?.numero_exterior ?? direccion?.numeroExterior ?? "",
      numeroInterior:
        direccion?.numero_interior ?? direccion?.numeroInterior ?? "",
      cp: direccion?.cp ?? "",
      localidadId: direccion?.localidadId ?? "",
      colonia: direccion?.coloniaId ?? "",
      municipio: direccion?.municipioId ?? "",
      distrito: direccion?.distritoId ?? "",
    };

    this.direccionEditForm.patchValue(this.direccionFormValues, {
      emitEvent: false,
    });

    this.direccionPreview = {
      localidad: direccion?.localidad ?? "",
      municipio: direccion?.municipio ?? "",
      distrito: direccion?.distrito ?? "",
      region: direccion?.region ?? "",
      colonia: direccion?.colonia ?? "",
    };

    // cargar catálogo de localidades/colonias del CP actual
    if (this.selectedCpId) {
      this.selectDataService
        .getById("codigos-postales", this.selectedCpId)
        .subscribe({
          next: (fullCpData: any) => {
            if (!fullCpData) return;

            this.localidadesOptions = (
              fullCpData.municipio?.localidades || []
            ).map((l: any) => ({
              value: l.id,
              label: l.nombre,
            }));

            this.coloniasOptions = (fullCpData.municipio?.colonias || []).map(
              (c: any) => ({
                value: c.id,
                label: c.nombre,
              }),
            );

            this.updateDireccionPreviewFromOptions(fullCpData);
          },
          error: (err) => {
            // console.error("Error al cargar CP actual:", err);
          },
        });
    }

    // ======== ORGANIZACIÓN =========
    this.organizacionFormValues = {
      organizacionId:
        this.data?.organizacion?.id ?? this.editData?.organizacion?.id ?? "",
      nombre_propietario:
        this.data?.organizacion?.nombre_propietario ??
        this.editData?.organizacion?.nombre_propietario ??
        "",
      telefono:
        this.data?.organizacion?.telefono ??
        this.editData?.organizacion?.telefono ??
        "",
      email:
        this.data?.organizacion?.email ??
        this.editData?.organizacion?.email ??
        "",
    };

    this.organizacionEditForm.patchValue(this.organizacionFormValues, {
      emitEvent: false,
    });

    // ======== VEHÍCULO =========
    this.vehiculoFormValues = {
      placa: this.data?.vehiculo?.placas?.[0]?.placa ?? "",
      marcaId: this.data?.vehiculo?.marca?.id ?? "",
      modelo: this.data?.vehiculo?.modelo ?? "",
      numero_serie: this.data?.vehiculo?.numero_serie ?? "",
      numero_motor: this.data?.vehiculo?.numero_motor ?? "",
      color: this.data?.vehiculo?.color ?? "",
      unicoDueno: this.data?.vehiculo?.unicoDueno ?? null,
      sitioId: this.data?.vehiculo?.sitio?.id ?? null,
      sitioNombre: this.getSitioNombre(this.data?.vehiculo?.sitio),
    };
    const sitioId = this.data?.vehiculo?.sitio?.id ?? null;

    if (sitioId) {
      this.vehiculoEditForm.get("sitioId")?.setValue(sitioId, {
        emitEvent: true,
      });

      this.vehiculoEditForm.get("sitioId")?.markAsPristine();
      this.vehiculoEditForm.get("sitioId")?.markAsUntouched();
    }

    this.vehiculoEditForm.patchValue(this.vehiculoFormValues, {
      emitEvent: false,
    });

    // ======== CHOFERES =========

    this.choferesEditData = (this.editData?.choferes || []).map(
      (chofer: any) => {
        const propietarioCurp = this.editData?.persona?.curp ?? "";
        const choferCurp = chofer?.persona?.curp ?? "";

        const isSameAsPropietario =
          propietarioCurp &&
          choferCurp &&
          String(propietarioCurp).toUpperCase() ===
            String(choferCurp).toUpperCase();

        return {
          ...structuredClone(chofer),
          isNew: false,
          markedForDelete: false,
          sameAsPropietario: !!isSameAsPropietario,
        };
      },
    );

    this.isEditing = true;

    setTimeout(() => {
      this.propietarioEditReady = true;
      this.direccionEditReady = true;
      this.organizacionEditReady = true;
      this.vehiculoEditReady = true;
      this.choferesEditReady = true;
    });
  }

  cancelEdit() {
    this.data = structuredClone(this.originalBackup);

    this.editData = null;
    this.originalBackup = null;
    this.isEditing = false;

    // limpiar documentos seleccionados localmente
    this.documentosPendientes = {};

    // limpiar modal si estaba abierto
    this.previewDocumentUrl = null;
    this.previewDocumentTitle = "";

    // restaurar banderas de edición
    this.propietarioEditReady = false;
    this.direccionEditReady = false;
    this.organizacionEditReady = false;
    this.vehiculoEditReady = false;
    this.choferesEditReady = false;
    this.cpFueModificado = false;

    // limpiar opciones temporales de dirección
    this.localidadesOptions = [];
    this.coloniasOptions = [];

    const direccion = this.getDireccion();

    this.direccionPreview = {
      localidad: direccion?.localidad ?? "",
      municipio: direccion?.municipio ?? "",
      distrito: direccion?.distrito ?? "",
      region: direccion?.region ?? "",
      colonia: direccion?.colonia ?? "",
    };

    // regresar los formularios a estado limpio para que no queden errores rojos
    this.propietarioEditForm.markAsPristine();
    this.propietarioEditForm.markAsUntouched();

    this.direccionEditForm.markAsPristine();
    this.direccionEditForm.markAsUntouched();

    this.organizacionEditForm.markAsPristine();
    this.organizacionEditForm.markAsUntouched();

    this.vehiculoEditForm.markAsPristine();
    this.vehiculoEditForm.markAsUntouched();
  }

  // ===========================
  // MÚSLTIPLES VEHÍCULOS
  // ===========================

  /** Devuelve la lista de vehículos únicos (deduplicados por id) */
  getVehiculos(): any[] {
    let vehiculos: any[] = [];

    if (Array.isArray(this.data?.vehiculos) && this.data.vehiculos.length > 0) {
      vehiculos = this.data.vehiculos;
    } else if (this.data?.vehiculo) {
      vehiculos = [this.data.vehiculo];
    }

    // Deduplicar por id para evitar que los joins de TypeORM dupliquen registros
    const seen = new Set<number>();
    return vehiculos.filter((v: any) => {
      if (!v?.id || seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }

  /** Retorna el conteo correcto según la key del tab */
  getTabCount(countKey: string): number {
    if (countKey === 'vehiculos') {
      return this.getVehiculos().length;
    }
    if (countKey === 'choferes') {
      if (this.isEditing) return this.getChoferesVisibles().length;
      // Total de choferes sumando todos los vehículos
      const vehiculos = this.getVehiculos();
      if (vehiculos.length > 0) {
        return vehiculos.reduce((total: number, v: any) => total + (v.chofer?.length || 0), 0);
      }
      return this.data?.choferes?.length || 0;
    }
    if (countKey === 'documentos') {
      return this.getDocumentosCargados();
    }
    return 0;
  }

  /** Selecciona un vehículo para ver su detalle */
  seleccionarVehiculo(v: any) {
    this.selectedVehiculo = v;
    // Actualizar archivos del vehículo seleccionado
    this.archivosVehiculo = v?.archivos || [];
    // Actualizar data.vehiculo y choferes para que el detalle muestre este vehículo
    if (this.data) {
      this.data = {
        ...this.data,
        vehiculo: v,
        choferes: (v.chofer || []),
      };
    }
  }

  async generarQRCanvas(size: number = 400): Promise<HTMLCanvasElement | null> {
    if (!this.selectedVehiculo) return null;
    
    const identificador = this.selectedVehiculo.uuid;
    if (!identificador) {
      this.notificationService.showError('Error de Registro', 'Este vehículo no tiene un UUID válido, por lo que no se puede generar el código QR institucional. Contacte a soporte técnico.');
      return null;
    }

    try {
      const urlEscaneo = `${window.location.origin}/registro/${identificador}`;
      const canvas = document.createElement('canvas');
      
      await QRCode.toCanvas(canvas, urlEscaneo, {
        width: size,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      });

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = new Image();
        img.src = 'assets/images/icons/logo-semovi-principal.svg';
        
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });

        if (img.complete && img.naturalWidth > 0) {
          const logoWidth = Math.floor(size * 0.35);
          const logoHeight = (img.naturalHeight / img.naturalWidth) * logoWidth;
          const x = (canvas.width - logoWidth) / 2;
          const y = (canvas.height - logoHeight) / 2;

          ctx.fillStyle = '#ffffff';
          const padding = Math.floor(size * 0.02);
          ctx.beginPath();
          ctx.roundRect(x - padding, y - padding, logoWidth + (padding * 2), logoHeight + (padding * 2), size * 0.025);
          ctx.fill();

          ctx.drawImage(img, x, y, logoWidth, logoHeight);
        }
      }
      return canvas;
    } catch (error) {
      console.error('Error al generar QR:', error);
      this.notificationService.showError('Error', 'No se pudo generar el código QR.');
      return null;
    }
  }

  closeModalErrorUuid() {
    if (this.modalErrorUuid) {
      this.modalErrorUuid.close();
    }
  }

  async openQrModal() {
    if (!this.selectedVehiculo?.uuid) {
      if (this.modalErrorUuid) {
        this.modalErrorUuid.open();
      }
      return;
    }

    const canvas = await this.generarQRCanvas(400);
    if (canvas) {
      this.qrDataUrl = canvas.toDataURL('image/png');
      this.showQrModal = true;
    }
  }

  async descargarQRVehiculo() {
    const canvas = await this.generarQRCanvas(1200);
    if (canvas) {
      const qrDataUrl = canvas.toDataURL('image/png');
      const identificador = this.selectedVehiculo?.uuid || this.selectedVehiculo?.numero_serie || 'Vehiculo';
      const a = document.createElement('a');
      a.href = qrDataUrl;
      a.download = `QR_Vehiculo_${this.selectedVehiculo?.placas?.[0]?.placa || identificador}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      this.notificationService.showSuccess('Éxito', 'Código QR institucional generado y descargado correctamente.');
      this.showQrModal = false; // Cerramos el modal tras la descarga si estaba abierto
    }
  }

  /** Regresa a la lista de tarjetas de vehículos */
  volverALista() {
    this.selectedVehiculo = null;
    this.archivosVehiculo = [];
  }

  /** Convierte nombre de color a color CSS aproximado */
  getColorBg(color: string | undefined): string {
    if (!color) return '#94a3b8';
    const term = color.toLowerCase().trim();
    const found = VEHICLE_COLORS.find(c => c.name.toLowerCase() === term);
    return found ? found.hex : '#94a3b8';
  }

  // Método principal para guardar cambios

  saveEdit() {
    this.syncPropietarioToEditData();
    this.syncDireccionToEditData();
    this.syncOrganizacionToEditData();
    this.syncVehiculoToEditData();
    this.syncChoferesToEditData();

    if (!this.validarReglas()) return;

    const payload = this.buildChangedPayload(
      this.originalBackup,
      this.editData,
    );

    if (
      !Object.keys(payload).length &&
      !Object.keys(this.documentosPendientes).length
    ) {
      this.notificationService.showSuccess(
        "Sin modificaciones",
        "No se realizaron cambios en el registro.",
      );

      this.data = structuredClone(this.originalBackup);
      this.editData = null;
      this.originalBackup = null;
      this.documentosPendientes = {};
      this.isEditing = false;

      this.propietarioEditReady = false;
      this.direccionEditReady = false;
      this.organizacionEditReady = false;
      this.vehiculoEditReady = false;
      this.choferesEditReady = false;

      return;
    }

    const formData = this.buildUpdateFormData(payload);
    const registroId = Number(this.data?.id);

    if (!registroId) {
      this.notificationService.showError(
        "Error",
        "No se encontró el ID del registro.",
      );
      return;
    }

    this.registroService
      .updateRegistro(registroId, payload, this.documentosPendientes)
      .pipe(
        switchMap(() => this.registroService.getById(registroId.toString())),
      )
      .subscribe({
        next: (response) => {
          this.data = structuredClone(response);
          this.editData = structuredClone(response);
          this.originalBackup = structuredClone(response);
          this.documentosPendientes = {};
          this.isEditing = false;

          // IMPORTANTE:
          // Actualiza el estado del navegador para que si das refresh,
          // no vuelva a pintar la data vieja.
          window.history.replaceState(
            {
              ...history.state,
              data: structuredClone(response),
            },
            "",
            window.location.href,
          );

          this.notificationService.showSuccess(
            "Éxito",
            "Registro actualizado correctamente.",
          );
        },
        error: (err) => {
          // console.error("Error al actualizar registro:", err);
          if (err.status === 409 && err.error?.data) {
            this.conflictData = err.error.data;
            if (this.modalConflict) this.modalConflict.open();
          } else {
            this.notificationService.showError(
              "Error",
              "No se pudo actualizar el registro.",
            );
          }
        },
      });
  }

  private normalizeValue(value: any): any {
    if (value === "" || value === undefined || value === null) return null;
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed;
    }
    return value;
  }

  private hasChanged(a: any, b: any): boolean {
    const left = this.normalizeValue(a);
    const right = this.normalizeValue(b);

    return JSON.stringify(left) !== JSON.stringify(right);
  }

  private addIfChanged(
    payload: any,
    path: string[],
    originalValue: any,
    editedValue: any,
  ) {
    if (!this.hasChanged(originalValue, editedValue)) return;

    let ref = payload;

    path.forEach((key, index) => {
      if (index === path.length - 1) {
        ref[key] = editedValue;
      } else {
        ref[key] ??= {};
        ref = ref[key];
      }
    });
  }

  private buildChangedPayload(original: any, edited: any) {
    const payload: any = {};

    // =========================
    // PROPIETARIO
    // =========================
    this.addIfChanged(
      payload,
      ["propietario", "nuc"],
      original.nuc,
      edited.nuc,
    );

    this.addIfChanged(
      payload,
      ["propietario", "persona", "nombre"],
      original.persona?.nombre,
      edited.persona?.nombre,
    );

    this.addIfChanged(
      payload,
      ["propietario", "persona", "apellidoPaterno"],
      original.persona?.apellidoPaterno,
      edited.persona?.apellidoPaterno,
    );

    this.addIfChanged(
      payload,
      ["propietario", "persona", "apellidoMaterno"],
      original.persona?.apellidoMaterno,
      edited.persona?.apellidoMaterno,
    );

    this.addIfChanged(
      payload,
      ["propietario", "persona", "curp"],
      original.persona?.curp,
      edited.persona?.curp,
    );

    this.addIfChanged(
      payload,
      ["propietario", "persona", "telefono"],
      original.persona?.telefono,
      edited.persona?.telefono,
    );

    this.addIfChanged(
      payload,
      ["propietario", "persona", "email"],
      original.persona?.email,
      edited.persona?.email,
    );

    this.addIfChanged(
      payload,
      ["propietario", "modalidadId"],
      original.persona?.modalidadId ?? null,
      edited.persona?.modalidadId ?? null,
    );

    // =========================
    // DIRECCIÓN
    // =========================
    const originalDir =
      original.persona?.direccion ||
      original.direccion ||
      original.organizacion?.direccion ||
      {};

    const editedDir =
      edited.persona?.direccion ||
      edited.direccion ||
      edited.organizacion?.direccion ||
      {};

    this.addIfChanged(
      payload,
      ["propietario", "direccion", "calle"],
      originalDir.calle,
      editedDir.calle,
    );

    this.addIfChanged(
      payload,
      ["propietario", "direccion", "numeroExterior"],
      originalDir.numeroExterior ?? originalDir.numero_exterior,
      editedDir.numeroExterior ?? editedDir.numero_exterior,
    );

    this.addIfChanged(
      payload,
      ["propietario", "direccion", "numeroInterior"],
      originalDir.numeroInterior ?? originalDir.numero_interior,
      editedDir.numeroInterior ?? editedDir.numero_interior,
    );

    this.addIfChanged(
      payload,
      ["propietario", "direccion", "codigoPostal"],
      originalDir.codigoPostal ?? originalDir.cp ?? null,
      editedDir.codigoPostal ?? editedDir.cp ?? null,
    );

    this.addIfChanged(
      payload,
      ["propietario", "direccion", "localidadId"],
      originalDir.localidadId,
      editedDir.localidadId,
    );

    this.addIfChanged(
      payload,
      ["propietario", "direccion", "colonia"],
      originalDir.coloniaId ?? null,
      editedDir.colonia ?? null,
    );

    // =========================
    // ORGANIZACIÓN
    // =========================
    this.addIfChanged(
      payload,
      ["organizacion", "id"],
      original.organizacion?.id,
      edited.organizacion?.id,
    );

    this.addIfChanged(
      payload,
      ["organizacion", "nombre_propietario"],
      original.organizacion?.nombre_propietario,
      edited.organizacion?.nombre_propietario,
    );

    this.addIfChanged(
      payload,
      ["organizacion", "telefono"],
      original.organizacion?.telefono,
      edited.organizacion?.telefono,
    );

    this.addIfChanged(
      payload,
      ["organizacion", "email"],
      original.organizacion?.email,
      edited.organizacion?.email,
    );

    // =========================
    // VEHÍCULO
    // =========================
    this.addIfChanged(
      payload,
      ["vehiculo", "placa"],
      original.vehiculo?.placas?.[0]?.placa,
      edited.vehiculo?.placas?.[0]?.placa,
    );

    this.addIfChanged(
      payload,
      ["vehiculo", "marcaId"],
      original.vehiculo?.marca?.id,
      edited.vehiculo?.marca?.id,
    );

    this.addIfChanged(
      payload,
      ["vehiculo", "modelo"],
      original.vehiculo?.modelo,
      edited.vehiculo?.modelo,
    );

    this.addIfChanged(
      payload,
      ["vehiculo", "numero_serie"],
      original.vehiculo?.numero_serie,
      edited.vehiculo?.numero_serie,
    );

    this.addIfChanged(
      payload,
      ["vehiculo", "numero_motor"],
      original.vehiculo?.numero_motor,
      edited.vehiculo?.numero_motor,
    );

    this.addIfChanged(
      payload,
      ["vehiculo", "color"],
      original.vehiculo?.color,
      edited.vehiculo?.color,
    );

    this.addIfChanged(
      payload,
      ["vehiculo", "unicoDueno"],
      original.vehiculo?.unicoDueno,
      edited.vehiculo?.unicoDueno,
    );

    this.addIfChanged(
      payload,
      ["vehiculo", "sitioId"],
      original.vehiculo?.sitio?.id ?? null,
      edited.vehiculo?.sitio?.id ?? null,
    );

    // =========================
    // CHOFERES
    // =========================
    const choferesChanges = this.getChoferesChanges(
      original.choferes || [],
      edited.choferes || [],
    );

    if (choferesChanges.length) {
      payload.choferes = choferesChanges;
    }

    // =========================
    // DOCUMENTOS
    // =========================
    const documentosChanges = this.getDocumentosChanges();
    if (documentosChanges.length) {
      payload.documentos = documentosChanges;
    }

    return payload;
  }

  private getChoferesChanges(originalChoferes: any[], editedChoferes: any[]) {
    return editedChoferes
      .map((editedChofer) => {
        if (editedChofer.markedForDelete) {
          if (editedChofer.isNew) return null;

          return {
            id: editedChofer.id,
            action: "delete",
          };
        }

        const originalChofer = originalChoferes.find(
          (c) => c.id === editedChofer.id,
        );

        if (!originalChofer || editedChofer.isNew) {
          return {
            action: "create",
            data: this.buildChoferCreatePayload(editedChofer),
          };
        }

        const changes: any = {
          id: editedChofer.id,
          action: "update",
        };

        this.addIfChanged(
          changes,
          ["persona", "nombre"],
          originalChofer.persona?.nombre,
          editedChofer.persona?.nombre,
        );

        this.addIfChanged(
          changes,
          ["persona", "apellidoPaterno"],
          originalChofer.persona?.apellidoPaterno,
          editedChofer.persona?.apellidoPaterno,
        );

        this.addIfChanged(
          changes,
          ["persona", "apellidoMaterno"],
          originalChofer.persona?.apellidoMaterno,
          editedChofer.persona?.apellidoMaterno,
        );

        this.addIfChanged(
          changes,
          ["persona", "curp"],
          originalChofer.persona?.curp,
          editedChofer.persona?.curp,
        );

        this.addIfChanged(
          changes,
          ["persona", "telefono"],
          originalChofer.persona?.telefono,
          editedChofer.persona?.telefono,
        );

        this.addIfChanged(
          changes,
          ["persona", "email"],
          originalChofer.persona?.email,
          editedChofer.persona?.email,
        );

        this.addIfChanged(
          changes,
          ["licencia", "numero_licencia"],
          originalChofer.licencia?.[0]?.numero_licencia,
          editedChofer.licencia?.[0]?.numero_licencia,
        );

        this.addIfChanged(
          changes,
          ["licencia", "tipo_licencia"],
          originalChofer.licencia?.[0]?.tipo_licencia,
          editedChofer.licencia?.[0]?.tipo_licencia,
        );

        this.addIfChanged(
          changes,
          ["licencia", "fecha_vigencia"],
          originalChofer.licencia?.[0]?.fecha_vigencia,
          editedChofer.licencia?.[0]?.fecha_vigencia,
        );

        const hasRealChanges = Object.keys(changes).some(
          (key) => !["id", "action"].includes(key),
        );

        return hasRealChanges ? changes : null;
      })
      .filter(Boolean);
  }

  private getDocumentosChanges() {
    return Object.entries(this.documentosPendientes).map(([key, value]) => ({
      key,
      action: value.status, // nuevo | reemplazado
      fileName: value.file.name,
    }));
  }

  private buildUpdateFormData(payload: any): FormData {
    const formData = new FormData();

    formData.append("payload", JSON.stringify(payload));

    Object.entries(this.documentosPendientes).forEach(([key, value]) => {
      formData.append(`documentos.${key}`, value.file, value.file.name);
    });

    return formData;
  }

  validarReglas(): boolean {
    let isValid = true;

    // Si el CP no fue modificado, estos controles no deben bloquear el guardado.
    if (this.cpFueModificado) {
      ["cp", "localidadId", "colonia"].forEach((field) => {
        const control = this.direccionEditForm.get(field);
        control?.setValidators([Validators.required]);
        control?.updateValueAndValidity({ emitEvent: false });
      });
    } else {
      ["cp", "localidadId", "colonia"].forEach((field) => {
        const control = this.direccionEditForm.get(field);
        control?.clearValidators();
        control?.updateValueAndValidity({ emitEvent: false });
      });
    }

    const debeValidarDireccion =
      this.activeTab === "direccion" &&
      (this.cpFueModificado || this.direccionEditForm.dirty);

    const debeValidarOrganizacion =
      this.activeTab === "organizacion" || this.organizacionEditForm.dirty;

    const debeValidarVehiculo =
      this.activeTab === "vehiculo" || this.vehiculoEditForm.dirty;

    if (this.propietarioEditForm.invalid) {
      this.propietarioEditForm.markAllAsTouched();
      isValid = false;
    }

    if (debeValidarDireccion && this.direccionEditForm.invalid) {
      this.direccionEditForm.markAllAsTouched();
      isValid = false;
    }

    if (debeValidarOrganizacion && this.organizacionEditForm.invalid) {
      this.organizacionEditForm.markAllAsTouched();
      isValid = false;
    }

    if (debeValidarVehiculo && this.vehiculoEditForm.invalid) {
      this.vehiculoEditForm.markAllAsTouched();
      isValid = false;
    }

    const choferesActivos = this.getChoferesVisibles();

    if (choferesActivos.length < 1) {
      this.notificationService.showError(
        "Error de validación",
        "El registro debe tener al menos un chofer activo.",
      );
      isValid = false;
    }

    for (const chofer of choferesActivos) {
      const persona = chofer.persona || {};
      const licencia = chofer.licencia?.[0] || {};

      if (
        !persona.nombre ||
        !persona.apellidoPaterno ||
        !persona.curp ||
        !persona.telefono ||
        !licencia.numero_licencia
      ) {
        this.notificationService.showError(
          "Error de validación",
          "Todos los choferes activos deben tener nombre, apellido paterno, CURP, teléfono y número de licencia.",
        );

        isValid = false;
        break;
      }
    }

    if (!isValid) {
      this.notificationService.showError(
        "Error de validación",
        "Existen campos inválidos. Por favor, revise el formulario marcado en rojo.",
      );
    }

    return isValid;
  }

  // =========================
  // PROPIETARIO
  // =========================
  syncPropietarioToEditData() {
    const values = this.propietarioEditForm.getRawValue();

    this.editData.persona.nombre = values.nombre;
    this.editData.persona.apellidoPaterno = values.apellidoPaterno;
    this.editData.persona.apellidoMaterno = values.apellidoMaterno;
    this.editData.persona.curp =
      typeof values.curp === "string" ? values.curp.toUpperCase() : values.curp;
    this.editData.persona.telefono = values.telefono;
    this.editData.persona.email = values.correo;
    this.editData.nuc = values.nuc;

    // Mantenerlo disponible para el diff
    this.editData.persona.modalidadId = values.modalidad;
  }

  onPropietarioFieldChange(field: string, value: any) {
    const control = this.propietarioEditForm.get(field);
    if (!control) return;

    if (!this.propietarioEditReady && (value === null || value === undefined)) {
      return;
    }

    // Forzar mayúsculas si el cambio pasa por este método
    if (field === "curp" && typeof value === "string") {
      value = value.toUpperCase();
    }

    this.propietarioFormValues[field] = value ?? "";

    if (control.value !== value) {
      control.setValue(value ?? "", { emitEvent: true });
      control.markAsDirty();
      control.markAsTouched();
    }
  }

  // =========================
  // DIRECCIÓN
  // =========================
  onDireccionFieldChange(field: string, value: any) {
    const control = this.direccionEditForm.get(field);
    if (!control) return;

    if (!this.direccionEditReady && (value === null || value === undefined)) {
      return;
    }

    this.direccionFormValues[field] = value ?? "";

    if (control.value !== value) {
      control.setValue(value ?? "", { emitEvent: true });
      control.markAsDirty();
      control.markAsTouched();
    }
  }

  cpFueModificado = false;

  onDireccionCPSelected(cpData: any) {
    const form = this.direccionEditForm;

    const direccionOriginal =
      this.originalBackup?.persona?.direccion ||
      this.originalBackup?.direccion ||
      this.originalBackup?.organizacion?.direccion ||
      this.getDireccion() ||
      {};

    // Si el usuario limpia el selector, se restaura el domicilio original
    // y se evita que CP/localidad/colonia bloqueen el guardado.
    if (!cpData) {
      this.cpFueModificado = false;

      this.selectedCpId =
        direccionOriginal?.codigoPostalId ?? direccionOriginal?.cpId ?? null;
      this.selectedCpText = direccionOriginal?.cp ?? "";

      this.localidadesOptions = [];
      this.coloniasOptions = [];

      this.direccionFormValues = {
        ...this.direccionFormValues,
        cp: direccionOriginal?.cp ?? "",
        localidadId: direccionOriginal?.localidadId ?? "",
        colonia: direccionOriginal?.coloniaId ?? "",
        municipio: direccionOriginal?.municipioId ?? "",
        distrito: direccionOriginal?.distritoId ?? "",
      };

      form.patchValue(
        {
          cp: direccionOriginal?.cp ?? "",
          localidadId: direccionOriginal?.localidadId ?? "",
          colonia: direccionOriginal?.coloniaId ?? "",
          municipio: direccionOriginal?.municipioId ?? "",
          distrito: direccionOriginal?.distritoId ?? "",
        },
        { emitEvent: false },
      );

      ["cp", "localidadId", "colonia"].forEach((field) => {
        const control = form.get(field);
        control?.clearValidators();
        control?.updateValueAndValidity({ emitEvent: false });
        control?.markAsPristine();
        control?.markAsUntouched();
      });

      this.direccionPreview = {
        localidad: direccionOriginal?.localidad ?? "",
        municipio: direccionOriginal?.municipio ?? "",
        distrito: direccionOriginal?.distrito ?? "",
        region: direccionOriginal?.region ?? "",
        colonia: direccionOriginal?.colonia ?? "",
      };

      return;
    }

    this.cpFueModificado = true;

    ["cp", "localidadId", "colonia"].forEach((field) => {
      const control = form.get(field);
      control?.setValidators([Validators.required]);
      control?.updateValueAndValidity({ emitEvent: false });
    });

    this.selectedCpId = cpData.id ?? null;
    this.selectedCpText =
      cpData.codigoPostal ??
      cpData.codigo_postal ??
      cpData.name ??
      cpData.nombre ??
      "";

    this.localidadesOptions = [];
    this.coloniasOptions = [];

    this.selectDataService.getById("codigos-postales", cpData.id).subscribe({
      next: (fullCpData: any) => {
        if (!fullCpData) return;

        this.selectedCpId = fullCpData.id;

        const cpTexto =
          fullCpData.codigoPostal ??
          fullCpData.codigo_postal ??
          fullCpData.name ??
          fullCpData.nombre ??
          this.selectedCpText;

        this.selectedCpText = cpTexto;

        const municipioId = fullCpData.municipio?.id;
        const distritoId = fullCpData.municipio?.distrito?.id;
        const region = fullCpData.municipio?.distrito?.region;

        this.localidadesOptions = (fullCpData.municipio?.localidades || []).map(
          (l: any) => ({
            value: l.id,
            label: l.nombre,
          }),
        );

        this.coloniasOptions = (fullCpData.municipio?.colonias || []).map(
          (c: any) => ({
            value: c.id,
            label: c.nombre,
          }),
        );

        form.patchValue(
          {
            cp: cpTexto,
            municipio: municipioId || "",
            distrito: distritoId || "",
            localidadId: "",
            colonia: "",
          },
          { emitEvent: true },
        );

        this.direccionFormValues.cp = cpTexto;
        this.direccionFormValues.localidadId = "";
        this.direccionFormValues.colonia = "";
        this.direccionFormValues.municipio = municipioId || "";
        this.direccionFormValues.distrito = distritoId || "";

        ["localidadId", "colonia"].forEach((field) => {
          const control = form.get(field);
          control?.markAsPristine();
          control?.markAsUntouched();
          control?.updateValueAndValidity({ emitEvent: false });
        });

        this.direccionPreview = {
          localidad: "",
          colonia: "",
          municipio:
            fullCpData.municipio?.nombre ??
            fullCpData.municipio?.descripcion ??
            "",
          distrito:
            fullCpData.municipio?.distrito?.nombre ??
            fullCpData.municipio?.distrito?.descripcion ??
            "",
          region: region?.nombre ?? region?.descripcion ?? "",
        };
      },
      error: (err: any) => {
        // console.error("Error al cargar detalles del CP:", err);
      },
    });
  }

  updateDireccionPreviewFromOptions(fullCpData?: any) {
    const localidadId = this.direccionEditForm.get("localidadId")?.value;
    const coloniaId = this.direccionEditForm.get("colonia")?.value;

    const localidad = this.localidadesOptions.find(
      (l) => String(l.value) === String(localidadId),
    );

    const colonia = this.coloniasOptions.find(
      (c) => String(c.value) === String(coloniaId),
    );

    const municipio = fullCpData?.municipio;
    const distrito = municipio?.distrito;
    const region = distrito?.region;

    this.direccionPreview = {
      localidad: localidad?.label || "",
      colonia: colonia?.label || "",
      municipio:
        municipio?.nombre ??
        municipio?.descripcion ??
        this.direccionPreview.municipio,
      distrito:
        distrito?.nombre ??
        distrito?.descripcion ??
        this.direccionPreview.distrito,
      region:
        region?.nombre ?? region?.descripcion ?? this.direccionPreview.region,
    };
  }

  onDireccionLocalidadSelected(localidadId: any) {
    this.direccionEditForm.patchValue(
      {
        localidadId,
      },
      { emitEvent: true },
    );

    this.direccionFormValues.localidadId = localidadId;

    const localidad = this.localidadesOptions.find(
      (l) => String(l.value) === String(localidadId),
    );

    this.direccionPreview.localidad = localidad?.label || "";
  }

  onDireccionColoniaSelected(coloniaId: any) {
    this.direccionEditForm.patchValue(
      {
        colonia: coloniaId,
      },
      { emitEvent: true },
    );

    this.direccionFormValues.colonia = coloniaId;

    const colonia = this.coloniasOptions.find(
      (c) => String(c.value) === String(coloniaId),
    );

    this.direccionPreview.colonia = colonia?.label || "";
  }

  syncDireccionToEditData() {
    const values = this.direccionEditForm.getRawValue();

    if (!this.editData.persona.direccion) {
      this.editData.persona.direccion = {};
    }

    const originalDir =
      this.originalBackup?.persona?.direccion ||
      this.originalBackup?.direccion ||
      this.originalBackup?.organizacion?.direccion ||
      {};

    this.editData.persona.direccion.calle = values.calle;
    this.editData.persona.direccion.numeroExterior = values.numeroExterior;
    this.editData.persona.direccion.numeroInterior = values.numeroInterior;

    // El UpdateDireccionRegistroDto recibe codigoPostal como string.
    this.editData.persona.direccion.codigoPostal =
      values.cp || this.selectedCpText || originalDir.cp || null;

    this.editData.persona.direccion.localidadId =
      values.localidadId !== "" &&
      values.localidadId !== null &&
      values.localidadId !== undefined
        ? Number(values.localidadId)
        : (originalDir.localidadId ?? null);

    this.editData.persona.direccion.colonia =
      values.colonia !== "" &&
      values.colonia !== null &&
      values.colonia !== undefined
        ? Number(values.colonia)
        : (originalDir.coloniaId ?? null);
  }

  // =========================
  // ORGANIZACIÓN HELPERS
  // =========================

  getOrganizacionControl(name: string): FormControl<any> {
    return this.organizacionEditForm.controls[
      name as keyof typeof this.organizacionEditForm.controls
    ] as FormControl<any>;
  }

  onOrganizacionFieldChange(field: string, value: any) {
    const control = this.organizacionEditForm.get(field);
    if (!control) return;

    if (
      !this.organizacionEditReady &&
      (value === null || value === undefined)
    ) {
      return;
    }

    this.organizacionFormValues[field] = value ?? "";

    if (control.value !== value) {
      control.setValue(value ?? "", { emitEvent: true });
      control.markAsDirty();
      control.markAsTouched();
    }
  }

  onOrganizacionSelected(org: any) {
    if (!org) return;

    const organizacionId = org.id ?? "";

    this.organizacionEditForm.patchValue(
      {
        organizacionId,
      },
      { emitEvent: true },
    );

    this.organizacionFormValues.organizacionId = organizacionId;

    // Reflejo inmediato básico
    if (!this.editData.organizacion) {
      this.editData.organizacion = {};
    }

    this.editData.organizacion.id = organizacionId;
    this.editData.organizacion.nombre =
      org.name ?? org.nombre ?? this.editData.organizacion.nombre ?? "";

    // Petición al backend para traer datos completos
    this.selectDataService.getById("organizaciones", organizacionId).subscribe({
      next: (fullOrg: any) => {
        if (!fullOrg) return;

        this.organizacionEditForm.patchValue(
          {
            nombre_propietario: fullOrg.nombre_propietario ?? "",
            telefono: fullOrg.telefono ?? "",
            email: fullOrg.email ?? "",
          },
          { emitEvent: false },
        );

        this.organizacionFormValues.nombre_propietario =
          fullOrg.nombre_propietario ?? "";
        this.organizacionFormValues.telefono = fullOrg.telefono ?? "";
        this.organizacionFormValues.email = fullOrg.email ?? "";

        this.editData.organizacion = {
          ...this.editData.organizacion,
          id: fullOrg.id ?? organizacionId,
          nombre:
            fullOrg.nombre ?? fullOrg.name ?? this.editData.organizacion.nombre,
          nombre_propietario: fullOrg.nombre_propietario ?? "",
          telefono: fullOrg.telefono ?? "",
          email: fullOrg.email ?? "",
        };
      },
      error: (err) => {
        // console.error("Error al cargar datos de la organización:", err);
      },
    });
  }

  syncOrganizacionToEditData() {
    const values = this.organizacionEditForm.getRawValue();

    if (!this.editData.organizacion) {
      this.editData.organizacion = {};
    }

    this.editData.organizacion.id = values.organizacionId;
    this.editData.organizacion.nombre_propietario = values.nombre_propietario;
    this.editData.organizacion.telefono = values.telefono;
    this.editData.organizacion.email = values.email;
  }

  // =========================
  // VEHÍCULO HELPERS
  // =========================
  getVehiculoControl(name: string): FormControl<any> {
    return this.vehiculoEditForm.controls[
      name as keyof typeof this.vehiculoEditForm.controls
    ] as FormControl<any>;
  }

  onVehiculoFieldChange(field: string, value: any) {
    const control = this.vehiculoEditForm.get(field);
    if (!control) return;

    if (!this.vehiculoEditReady && (value === null || value === undefined)) {
      return;
    }

    // Forzar mayúsculas si el cambio pasa por este método
    if (
      (field === "numero_serie" || field === "placa") &&
      typeof value === "string"
    ) {
      value = value.toUpperCase();
    }

    this.vehiculoFormValues[field] = value ?? "";

    if (control.value !== value) {
      control.setValue(value ?? "", { emitEvent: true });
      control.markAsDirty();
      control.markAsTouched();
    }
  }

  onVehiculoMarcaSelected(marca: any) {
    if (!marca) return;

    const marcaId = marca.id ?? "";
    this.vehiculoEditForm.patchValue(
      {
        marcaId,
      },
      { emitEvent: true },
    );

    this.vehiculoFormValues.marcaId = marcaId;

    if (!this.editData.vehiculo.marca) {
      this.editData.vehiculo.marca = {};
    }

    this.editData.vehiculo.marca.id = marcaId;
    this.editData.vehiculo.marca.nombre =
      marca.name ?? marca.nombre ?? this.editData.vehiculo.marca.nombre ?? "";
  }

  onVehiculoSitioSelected(sitio: any) {
    if (!sitio) {
      this.vehiculoEditForm.patchValue({ sitioId: null }, { emitEvent: true });

      this.vehiculoFormValues.sitioId = null;
      this.vehiculoFormValues.sitioNombre = "Independiente";

      if (!this.editData.vehiculo) {
        this.editData.vehiculo = {};
      }
      this.editData.vehiculo.sitio = null;
      return;
    }

    const sitioId = sitio.id ?? sitio.value ?? null;
    const sitioNombre = this.getSitioNombre(sitio);

    this.vehiculoEditForm.patchValue({ sitioId }, { emitEvent: true });

    this.vehiculoFormValues.sitioId = sitioId;
    this.vehiculoFormValues.sitioNombre = sitioNombre;

    if (!this.editData.vehiculo) {
      this.editData.vehiculo = {};
    }
    this.editData.vehiculo.sitio = {
      ...(this.editData.vehiculo.sitio || {}),
      id: sitioId,
      nombre_sitio: sitioNombre,
    };
  }

  syncVehiculoToEditData() {
    const values = this.vehiculoEditForm.getRawValue();

    if (!this.editData.vehiculo) {
      this.editData.vehiculo = {};
    }

    this.editData.vehiculo.modelo = values.modelo;
    this.editData.vehiculo.numero_serie =
      typeof values.numero_serie === "string"
        ? values.numero_serie.toUpperCase()
        : values.numero_serie;
    this.editData.vehiculo.numero_motor = values.numero_motor;
    this.editData.vehiculo.color = values.color;
    this.editData.vehiculo.unicoDueno = values.unicoDueno;

    if (!this.editData.vehiculo.placas) {
      this.editData.vehiculo.placas = [{}];
    }
    if (!this.editData.vehiculo.placas[0]) {
      this.editData.vehiculo.placas[0] = {};
    }

    this.editData.vehiculo.placas[0].placa =
      typeof values.placa === "string"
        ? values.placa.toUpperCase()
        : values.placa;

    if (!this.editData.vehiculo.marca) {
      this.editData.vehiculo.marca = {};
    }
    this.editData.vehiculo.marca.id = values.marcaId;

    if (
      values.sitioId !== "" &&
      values.sitioId !== null &&
      values.sitioId !== undefined
    ) {
      this.editData.vehiculo.sitio = {
        ...(this.editData.vehiculo.sitio || {}),
        id: values.sitioId,
      };
    } else if (this.vehiculoEditForm.get("sitioId")?.dirty) {
      this.editData.vehiculo.sitio = null;
    } else {
      this.editData.vehiculo.sitio =
        this.originalBackup?.vehiculo?.sitio ?? null;
    }
  }

  getSitioNombre(sitio: any): string {
    return (
      sitio?.nombre_sitio ??
      sitio?.nombre ??
      sitio?.name ??
      sitio?.descripcion ??
      "Independiente"
    );
  }

  // =========================
  // CHOFERES HELPERS
  // =========================
  getChoferesVisibles(): any[] {
    return (this.choferesEditData || []).filter((c) => !c.markedForDelete);
  }

  getChoferesParaRender(): any[] {
    return this.isEditing ? this.choferesEditData : this.data?.choferes || [];
  }

  isChoferSameAsPropietario(chofer: any): boolean {
    return !!chofer?.sameAsPropietario;
  }

  isChoferNuevo(chofer: any): boolean {
    return !!chofer?.isNew;
  }

  isChoferMarcadoParaBaja(chofer: any): boolean {
    return !!chofer?.markedForDelete;
  }

  puedeQuitarChofer(chofer: any): boolean {
    if (!this.isEditing) return false;
    if (!chofer) return false;
    if (this.isChoferSameAsPropietario(chofer)) return false;
    if (this.isChoferMarcadoParaBaja(chofer)) return false;

    return this.getChoferesVisibles().length > 1;
  }

  puedeEditarPersonaChofer(chofer: any): boolean {
    if (!this.isEditing) return false;
    if (chofer?.markedForDelete) return false;

    // Si el chofer es el propietario, no se editan sus datos personales aquí.
    return !this.isChoferSameAsPropietario(chofer);
  }

  puedeEditarLicenciaChofer(chofer: any): boolean {
    if (!this.isEditing) return false;
    if (chofer?.markedForDelete) return false;

    // La licencia sí se puede editar aunque sea el propietario.
    return true;
  }

  agregarChofer() {
    const nuevoChofer = {
      tempId: `tmp_${Date.now()}_${++this.choferTempIdCounter}`,
      isNew: true,
      markedForDelete: false,
      sameAsPropietario: false,
      persona: {
        nombre: "",
        apellidoPaterno: "",
        apellidoMaterno: "",
        curp: "",
        telefono: "",
        email: "",
      },
      licencia: [
        {
          numero_licencia: "",
          tipo_licencia: "A",
          fecha_vigencia: new Date().toISOString().slice(0, 10),
        },
      ],
    };

    this.choferesEditData.push(nuevoChofer);
  }

  quitarChofer(chofer: any) {
    if (this.isChoferSameAsPropietario(chofer)) {
      this.notificationService.showError(
        "Acción no permitida",
        "No se puede quitar al propietario porque también está registrado como chofer.",
      );
      return;
    }

    if (this.getChoferesVisibles().length <= 1) {
      this.notificationService.showError(
        "Acción no permitida",
        "El registro debe conservar al menos un chofer.",
      );
      return;
    }

    if (chofer.isNew) {
      this.choferesEditData = this.choferesEditData.filter(
        (c) => c.tempId !== chofer.tempId,
      );
      return;
    }

    chofer.markedForDelete = true;
  }

  restaurarChofer(chofer: any) {
    chofer.markedForDelete = false;
  }

  toggleChoferSameAsPropietario(chofer: any, checked: boolean) {
    if (chofer.markedForDelete) return;

    chofer.sameAsPropietario = checked;

    if (checked) {
      this.syncChoferFromPropietario(chofer);
    }
  }

  syncChoferFromPropietario(chofer: any) {
    if (!this.editData?.persona) return;

    chofer.persona = {
      ...(chofer.persona || {}),
      id: this.editData.persona.id,
      nombre: this.editData.persona.nombre ?? "",
      apellidoPaterno: this.editData.persona.apellidoPaterno ?? "",
      apellidoMaterno: this.editData.persona.apellidoMaterno ?? "",
      curp: this.editData.persona.curp ?? "",
      telefono: this.editData.persona.telefono ?? "",
      email: this.editData.persona.email ?? "",
      direccion: structuredClone(this.editData.persona.direccion || {}),
    };
  }

  syncChoferesWithPropietarioIfNeeded() {
    this.choferesEditData = this.choferesEditData.map((chofer) => {
      if (chofer.sameAsPropietario && !chofer.markedForDelete) {
        this.syncChoferFromPropietario(chofer);
      }
      return chofer;
    });
  }

  setChoferLicencia(chofer: any, value: string) {
    if (!chofer.licencia) {
      chofer.licencia = [];
    }

    if (!chofer.licencia[0]) {
      chofer.licencia[0] = {
        numero_licencia: "",
        tipo_licencia: "A",
        fecha_vigencia: new Date().toISOString().slice(0, 10),
      };
    }

    chofer.licencia[0].numero_licencia =
      typeof value === "string" ? value.toUpperCase() : value;
  }

  syncChoferesToEditData() {
    this.syncChoferesWithPropietarioIfNeeded();

    this.choferesEditData.forEach((chofer) => {
      if (chofer.persona && typeof chofer.persona.curp === "string") {
        chofer.persona.curp = chofer.persona.curp.toUpperCase();
      }

      if (chofer.licencia?.[0]?.numero_licencia) {
        chofer.licencia[0].numero_licencia =
          chofer.licencia[0].numero_licencia.toUpperCase();
      }
    });

    this.editData.choferes = structuredClone(this.choferesEditData);
  }

  onChoferCurpInput(chofer: any, event: any) {
    const value = event?.target?.value ?? event;
    if (typeof value === "string") {
      chofer.persona.curp = value.toUpperCase();
    }
  }

  private buildChoferCreatePayload(chofer: any) {
    return {
      persona: {
        nombre: chofer.persona?.nombre ?? "",
        apellidoPaterno: chofer.persona?.apellidoPaterno ?? "",
        apellidoMaterno: chofer.persona?.apellidoMaterno ?? "",
        curp: chofer.persona?.curp ?? "",
        telefono: chofer.persona?.telefono ?? "",
        email: chofer.persona?.email ?? "",
      },
      licencia: [
        {
          numero_licencia: chofer.licencia?.[0]?.numero_licencia ?? "",
          tipo_licencia: chofer.licencia?.[0]?.tipo_licencia ?? "A",
          fecha_vigencia:
            chofer.licencia?.[0]?.fecha_vigencia ??
            new Date().toISOString().slice(0, 10),
        },
      ],
    };
  }

  // =========================
  // DOCUMENTOS HELPERS
  // =========================

  openDocumentPreview(doc: { key: string; title: string }) {
    const archivo = this.getArchivoExistente(doc.key);
    if (!archivo?.pdf) return;

    const finalUrl = this.buildApiFileUrl(archivo.pdf);

    this.http.get(finalUrl, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        this.clearDocumentoNoDisponible(doc.key);
        this.revokePreviewBlobUrl();
        this.previewBlobUrl = URL.createObjectURL(blob);
        this.previewDocumentTitle = doc.title;
        this.previewDocumentUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.previewBlobUrl);
      },
      error: () => {
        this.markDocumentoNoDisponible(doc.key);
        this.notificationService.showError('No se pudo abrir el documento', 'No fue posible previsualizar el archivo.');
      },
    });
  }

  closeDocumentPreview() {
    this.revokePreviewBlobUrl();
    this.previewDocumentUrl = null;
    this.previewDocumentTitle = "";
  }

  private revokePreviewBlobUrl() {
    if (this.previewBlobUrl) {
      URL.revokeObjectURL(this.previewBlobUrl);
      this.previewBlobUrl = null;
    }
  }

  private buildApiFileUrl(filePath: string): string {
    const cleanBase = environment.apiUrl.replace(/\/+$/, '');
    const cleanPath = filePath.replace(/^\/+/, '');
    return `${cleanBase}/${cleanPath}`;
  }

  private markDocumentoNoDisponible(key?: string) {
    if (!key) return;
    this.documentosNoDisponibles[key] = true;
    this.cdr.markForCheck();
  }

  private clearDocumentoNoDisponible(key?: string) {
    if (!key) return;
    if (this.documentosNoDisponibles[key]) {
      delete this.documentosNoDisponibles[key];
      this.cdr.markForCheck();
    }
  }

  triggerFileInput(input: HTMLInputElement) {
    input.click();
  }

  isDocumentoDisabled(key: string): boolean {
    if (!this.vehiculoEditForm) return false;
    if (key === 'compra_venta') {
      const isUnico = this.vehiculoEditForm.get('unicoDueno')?.value;
      return isUnico === true || String(isUnico) === 'true';
    }
    return false;
  }

  onFileSelected(event: Event, key: string) {
    if (key === 'compra_venta' && this.isDocumentoDisabled(key)) {
      this.notificationService.showError("Acción no permitida", "El comprobante de compra-venta solo aplica para varios dueños.");
      return;
    }

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const validationError = this.validatePdfDocument(file);
    if (validationError) {
      this.notificationService.showError('Archivo inválido', validationError);
      input.value = '';
      return;
    }

    this.documentosPendientes[key] = {
      file,
      status: "nuevo",
      message: "Archivo PDF cargado localmente. Pendiente por guardar.",
    };

    // console.log("archivo detectado", key, this.documentosPendientes[key]);
    input.value = "";
  }

  onReplaceFileSelected(event: Event, key: string) {
    if (key === 'compra_venta' && this.isDocumentoDisabled(key)) {
      this.notificationService.showError("Acción no permitida", "El comprobante de compra-venta solo aplica para varios dueños.");
      return;
    }

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const validationError = this.validatePdfDocument(file);
    if (validationError) {
      this.notificationService.showError('Archivo inválido', validationError);
      input.value = '';
      return;
    }

    this.documentosPendientes[key] = {
      file,
      status: "reemplazado",
      message: "Archivo PDF reemplazado localmente. Pendiente por guardar.",
    };

    // console.log("archivo detectado", key, this.documentosPendientes[key]);
    input.value = "";
  }

  private validatePdfDocument(file: File): string | null {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) return 'Solo se permiten archivos PDF.';
    if (file.size > this.maxDocumentSizeBytes) return 'El archivo excede el tamaño máximo permitido de 5MB.';
    return null;
  }

  eliminarDocumento(key: string) {
    if (!this.data?.archivos) return;

    this.data.archivos = this.data.archivos.filter(
      (a: any) => (a.tipo || "").toLowerCase() !== key.toLowerCase(),
    );
  }

  descargarArchivo(url: string | undefined, forceDownload: boolean = false, key?: string) {
    if (!url) return;
    const finalUrl = forceDownload
      ? `${this.buildApiFileUrl(url)}?download=true`
      : this.buildApiFileUrl(url);
    window.open(finalUrl, "_blank");
  }

  getArchivoExistente(key: string) {
    const keyLower = (key || '').toLowerCase();
    // FACTURA y COMPRA_VENTA son archivos del vehículo, no del propietario
    const esArchivoVehiculo = keyLower === 'factura' || keyLower === 'compra_venta';
    const pool = esArchivoVehiculo
      ? (this.archivosVehiculo || [])
      : (this.data?.archivos || []);
    return pool.find((a: any) => (a.tipo || '').toLowerCase() === keyLower);
  }

  hasDocumento(key: string): boolean {
    return !!this.documentosPendientes[key] || !!this.getArchivoExistente(key);
  }

  getDocumentoEstado(key: string): string {
    const pendiente = this.documentosPendientes[key];
    const existente = this.getArchivoExistente(key);

    if (pendiente?.status === "nuevo") {
      return "Archivo PDF cargado, listo para guardar";
    }

    if (pendiente?.status === "reemplazado") {
      return "Archivo PDF reemplazado, listo para guardar";
    }

    if (existente) {
      return "Archivo existente";
    }

    return "No cargado";
  }

  isDocumentoPendiente(key: string): boolean {
    return !!this.documentosPendientes[key];
  }
}
