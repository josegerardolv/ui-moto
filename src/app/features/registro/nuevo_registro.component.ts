import { Component, OnInit, OnDestroy, Renderer2, Inject, ViewChild, inject, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, FormControl, FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { InputEnhancedComponent } from '@/app/shared/components/inputs/input-enhanced.component';
import { InstitutionalButtonComponent } from '@/app/shared/components/buttons/institutional-button.component';
import { StepperFormComponent, FormSchema, StepConfiguration } from '@/app/shared/components/forms/stepper-form.component';
import { FileDropzoneComponent } from '@/app/shared/components/file-dropzone/file-dropzone.component';
import { LayoutWrapperComponent } from '@/app/shared/layout/layout-wrapper.component';
import { RegistroService } from '@/app/core/services/registro.service';
import { CreateRegistroDto } from '@/app/core/models/registro.model';
import { NotificationService } from '@/app/core/services/notification.service';
import { SelectSearchComponent } from '@/app/shared/components/inputs/select-search.component';
import { ModalComponent } from '@/app/shared/components/modals/modal.component';
import { SelectComponent } from '@/app/shared/components/inputs/select.component';
import { SelectDataService } from '@/app/core/services/select-data.service';
import { PersonaService } from '@/app/core/services/persona.service';
import { ColorPickerComponent } from '@/app/shared/components/inputs/color-picker.component';

@Component({
    selector: 'app-nuevo-registro',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        RouterModule,
        InputEnhancedComponent,
        InstitutionalButtonComponent,
        StepperFormComponent,
        FileDropzoneComponent,
        SelectSearchComponent,
        ColorPickerComponent,
        ModalComponent
    ],
    templateUrl: './nuevo_registro.component.html'
})

export class NuevoRegistroComponent implements OnInit, OnDestroy, AfterViewInit {


    @ViewChild(StepperFormComponent) stepperForm!: StepperFormComponent;
    @ViewChild('modalChoferNotFound') modalChoferNotFound!: ModalComponent;
    @ViewChild('modalBuscarPropietario') modalBuscarPropietario!: ModalComponent;
    @ViewChild('modalConflict') modalConflict!: ModalComponent;

    conflictData: any = null;

    private layoutWrapper = inject(LayoutWrapperComponent, { optional: true });
    private registroService = inject(RegistroService);
    private notificationService = inject(NotificationService);
    private selectDataService = inject(SelectDataService);
    private personaService = inject(PersonaService);
    private cdr = inject(ChangeDetectorRef);

    currentStep = 1;
    choferes: number[] = [0];
    documentoActualIndex = 0;
    propietarioEsChofer: boolean = false;
    isEditMode: boolean = false;
    editData: any = null;
    private editRegistroId: string | null = null;
    curpBusquedaInit: string = '';
    isSearchingPropietario: boolean = false;
    searchPropietarioError: boolean = false;
    isInitialSetupDone: boolean = false;
    isProceedingToForm: boolean = false;
    personaNoEncontradaModal: boolean = false;
    propietarioExistente: boolean = false;
    propietarioId: number | null = null;
    personaEncontradaModal: any = null;
    isPropietarioModal: boolean = false;

    // ESTADOS AGREGADOS PARA CONTROLAR DIRECCIÓN Y LIMPIEZA VISUAL
    showCatalogos: boolean = true;
    isMunicipioDistritoLocked: boolean = false;

    // Estados para el Paso 3 organizacion
    showOrganizacionFields: boolean = false;
    isOrganizacionReadonly: boolean = false;
    isNuevaOrganizacion: boolean = false;

    // Estados para el Paso 5 (Choferes)
    isChoferReadonly: boolean[] = [false];
    isChoferHabilitado: boolean[] = [false];
    isLicenciaReadonly: boolean[] = [false];
    choferNoEncontradoIndex: number = -1;

    documentosRequeridos = [
        { id: 'ine', title: 'Identificación Oficial (INE)', controlName: 'documentoIne' },
        { id: 'concesion', title: 'Concesión (Opcional)', controlName: 'documentoConcesion' },
        { id: 'curp', title: 'CURP', controlName: 'documentoCurp' },
        { id: 'comprobante', title: 'Comprobante de Domicilio', controlName: 'documentoComprobante' },
        { id: 'factura', title: 'Factura', controlName: 'documentoFactura' }
    ];

    buttonConfig: any = {
        variant: 'outline',
        type: 'button',
        customClass: 'flex items-center justify-center gap-2 w-full sm:w-auto'
    };

    validationMap: any = {
        nombre: { required: true, minLength: 2, onlyLetters: true },
        apellidoPaterno: { required: true, minLength: 2, onlyLetters: true },
        apellidoMaterno: { minLength: 2, onlyLetters: true },
        nuc: {},
        modalidad: { required: true },
        curp: {
            required: true,
            minLength: 18,
            maxLength: 18,
            pattern: /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/i,
            messages: {
                required: 'El CURP es obligatorio',
                minLength: 'El CURP debe tener exactamente 18 caracteres',
                maxLength: 'El CURP debe tener exactamente 18 caracteres',
                pattern: 'El formato del CURP es inválido'
            }
        },
        telefono: { required: true, onlyNumbers: true, maxLength: 10, minLength: 10 },
        correo: { required: true, email: true },
        calle: { required: true },
        numeroExterior: { required: true },
        numeroInterior: {},
        colonia: { required: true },
        localidadId: { required: true },
        municipio: { required: true },
        distrito: { required: true },
        cp: { required: true, onlyNumbers: true },
        nombreOrganizacion: { required: true },
        nombrePropietario: { required: true },
        telefonoOrganizacion: { required: true, onlyNumbers: true, maxLength: 10, minLength: 10 },
        correoOrganizacion: { required: true, email: true },
        placa: {
            minLength: 6,
            maxLength: 6,
            pattern: /^[1-9][Pp](?!000)\d{3}[MmNn]$/i,
            messages: {
                minLength: 'La placa debe tener exactamente 6 caracteres',
                maxLength: 'La placa debe tener exactamente 6 caracteres',
                pattern: 'Formato inválido. Ej: 1P001M (1-9, P, 001-999, M/N)'
            }
        },
        modelo: {
            required: true,
            onlyNumbers: true,
            maxLength: 4,
            pattern: /^\d{4}$/,
            messages: {
                pattern: 'El modelo debe ser un año de 4 dígitos'
            }
        },
        marca: { required: true },
        serie: {
            required: true,
            minLength: 17,
            maxLength: 17,
            pattern: /^[1-9A-HJ-NPR-Z]{3}[A-HJ-NPR-Z0-9]{5}[0-9X][A-HJ-NPR-Z0-9][A-HJ-NPR-Z0-9][0-9]{6}$/i,
            messages: {
                required: 'El número de serie es obligatorio',
                minLength: 'El número de serie (VIN) debe tener 17 caracteres',
                maxLength: 'El número de serie (VIN) debe tener 17 caracteres',
                pattern: 'Formato VIN inválido (solo letras y números, sin I, O, Q)'
            }
        },
        numeroMotor: { required: true },
        color: { required: true },
        sitio: {},
        unicoDueno: { required: true },
        nombreChofer_0: { required: true, onlyLetters: true },
        apellidoPaternoChofer_0: { required: true, onlyLetters: true },
        apellidoMaternoChofer_0: { minLength: 2, onlyLetters: true },
        curpChofer_0: {
            required: true,
            minLength: 18,
            maxLength: 18,
            pattern: /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/i,
            messages: {
                required: 'El CURP es obligatorio',
                minLength: 'El CURP debe tener exactamente 18 caracteres',
                maxLength: 'El CURP debe tener exactamente 18 caracteres',
                pattern: 'El formato del CURP es inválido'
            }
        },
        telefonoChofer_0: { required: true, onlyNumbers: true, maxLength: 10, minLength: 10 },
        correoChofer_0: { required: true, email: true },
        licenciaChofer_0: { required: true },
        documentoIne: { required: true },
        documentoConcesion: {},
        documentoCurp: { required: true },
        documentoComprobante: { required: true },
        documentoFactura: { required: true },
        documentoCompraVenta: { required: true }
    };

    formSchema: FormSchema = {

        step1: {
            nombre: ['', Validators.required],
            apellidoPaterno: ['', Validators.required],
            apellidoMaterno: [''],
            nuc: ['',],
            // modalidad: ['', Validators.required],
            // (Temporal) Se fijó el valor en 17 (MOTOTAXI)
            modalidad: [17, Validators.required],
            curp: ['', [Validators.required, Validators.pattern(
                /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/i
            ), Validators.minLength(18), Validators.maxLength(18)]],
            telefono: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
            correo: ['', [Validators.required, Validators.email]],
            calle: ['', Validators.required],
            numeroExterior: ['', Validators.required],
            numeroInterior: [''],
            colonia: ['', Validators.required],
            localidadId: ['', Validators.required],
            municipio: ['', Validators.required],
            distrito: ['', Validators.required],
            cp: ['', [Validators.required]],
        },

        step2: {
            nombreOrganizacion: ['', Validators.required],
            nombrePropietario: ['', Validators.required],
            telefonoOrganizacion: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
            correoOrganizacion: ['', [Validators.required, Validators.email]]
        },

        step3: {
            placa: ['', [Validators.minLength(6), Validators.maxLength(6), Validators.pattern(/^[1-9][Pp](?!000)\d{3}[MmNn]$/i)]],
            modelo: ['', [Validators.required, Validators.pattern(/^\d{4}$/), Validators.maxLength(4)]],
            marca: ['', Validators.required],
            serie: ['', [
                Validators.required,
                Validators.minLength(17),
                Validators.maxLength(17),
                Validators.pattern(/^[1-9A-HJ-NPR-Z]{3}[A-HJ-NPR-Z0-9]{5}[0-9X][A-HJ-NPR-Z0-9][A-HJ-NPR-Z0-9][0-9]{6}$/i)
            ]],
            numeroMotor: ['', Validators.required],
            color: ['', Validators.required],
            sitio: ['',],
            unicoDueno: [null, Validators.required]
        },

        step4: {
            nombreChofer_0: ['', Validators.required],
            apellidoPaternoChofer_0: ['', Validators.required],
            apellidoMaternoChofer_0: [''],
            curpChofer_0: ['', [Validators.required, Validators.pattern(
                /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/i
            ), Validators.minLength(18), Validators.maxLength(18)]],
            telefonoChofer_0: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
            correoChofer_0: ['', [Validators.required, Validators.email]],
            licenciaChofer_0: ['', Validators.required]
        },

        step5: {
            documentoIne: [null, Validators.required],
            documentoConcesion: [null],
            documentoCurp: [null, Validators.required],
            documentoComprobante: [null, Validators.required],
            documentoFactura: [null, Validators.required],
            documentoCompraVenta: [null] // Empieza sin validación; se agregará dinámicamente
        }
    };

    stepsConfig: StepConfiguration[] = [
        { id: 'step1', title: 'Propietario', subtitle: 'Información del propietario y domicilio' },
        { id: 'step2', title: 'Organización', subtitle: 'Organización a la que pertenece el Propietario' },
        { id: 'step3', title: 'Vehículo', subtitle: 'Datos del vehículo' },
        { id: 'step4', title: 'Choferes', subtitle: 'Datos del chofer' },
        { id: 'step5', title: 'Documentos', subtitle: 'Carga de archivos PDF' }
    ];

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private renderer: Renderer2,
        @Inject(DOCUMENT) private document: Document
    ) { }

    ngOnInit() {
        const state = history.state;

        if (state && state.mode === 'edit') {
            this.isEditMode = true;
            this.editData = state.data;
            this.editRegistroId = state.data?.id ?? null;

            setTimeout(() => {
                this.loadEditData();
            }, 0);
        }
    }

    ngAfterViewInit() {
        if (!this.isEditMode) {
            this.isInitialSetupDone = false;
            // Abrimos el modal de inicio para decidir si es nuevo o buscar existente
            setTimeout(() => {
                if (this.modalBuscarPropietario) {
                    this.modalBuscarPropietario.open();
                }
            }, 100);
        } else {
            this.isInitialSetupDone = true;
        }

        if (this.stepperForm && this.stepperForm.masterFormGroup) {
            this.stepperForm.masterFormGroup.valueChanges.subscribe(values => {
                if (!values) return;
                const updates: Record<string, string> = {};
                let hasChanges = false;

                const keysToUppercase = ['curp', 'serie', 'placa'];

                Object.keys(values).forEach(key => {
                    if (keysToUppercase.includes(key) || key.startsWith('curpChofer_')) {
                        if (typeof values[key] === 'string' && values[key] !== values[key].toUpperCase()) {
                            updates[key] = values[key].toUpperCase();
                            hasChanges = true;
                        }
                    }
                });

                if (hasChanges) {
                    this.stepperForm.masterFormGroup.patchValue(updates, { emitEvent: false });
                }
            });
        }
    }

    loadEditData() {
        if (!this.stepperForm || !this.editData) return;

        const form = this.stepperForm.masterFormGroup;

        const data = this.editData;

        // 🔹 STEP 1 - PERSONA
        form.patchValue({
            nombre: data.persona?.nombre || '',
            apellidoPaterno: data.persona?.apellido_paterno || '',
            apellidoMaterno: data.persona?.apellido_materno || '',
            nuc: data.nuc || '',
            modalidad: data.persona?.modalidad || '',
            curp: data.persona?.curp || '',
            telefono: data.persona?.telefono || '',
            correo: data.persona?.correo || '',
            // 🔹 DIRECCIÓN (Ahora en STEP 1)
            calle: data.direccion?.calle || '',
            numeroExterior: data.direccion?.numero_exterior || '',
            numeroInterior: data.direccion?.numero_interior || '',
            colonia: data.direccion?.colonia || '',
            municipio: data.direccion?.municipio || '',
            cp: data.direccion?.cp || ''
        });

        // 🔹 STEP 2 - ORGANIZACIÓN
        form.patchValue({
            nombreOrganizacion: data.organizacion?.nombre || '',
            nombrePropietario: data.organizacion?.nombre_propietario || '',
            telefonoOrganizacion: data.organizacion?.telefono || '',
            correoOrganizacion: data.organizacion?.correo || ''
        });
        this.showOrganizacionFields = true;
        this.isOrganizacionReadonly = true;

        // 🔹 STEP 3 - VEHÍCULO
        form.patchValue({
            placa: data.vehiculo?.placa || '',
            modelo: data.vehiculo?.modelo || '',
            marca: data.vehiculo?.marca || '',
            serie: data.vehiculo?.serie || '',
            numeroMotor: data.vehiculo?.numero_motor || '',
            color: data.vehiculo?.color || '',
            sitio: data.vehiculo?.sitio || '',
            unicoDueno: data.vehiculo?.unico_dueno ?? null
        });

        // 🔹 STEP 4 - CHOFERES (DINÁMICO): ampliar esquema primero; patch tras crear controles en el stepper
        if (data.choferes && data.choferes.length > 0) {
            this.choferes = [];
            data.choferes.forEach((_c: unknown, index: number) => {
                this.choferes.push(index);
                this.isChoferHabilitado[index] = true;
                if (index > 0) {
                    this.validationMap = {
                        ...this.validationMap,
                        ...this.getChoferValidation(index)
                    };
                    this.formSchema['step4'] = {
                        ...this.formSchema['step4'],
                        ...this.getChoferSchema(index)
                    };
                }
            });
            this.formSchema = { ...this.formSchema };

            setTimeout(() => {
                const fg = this.stepperForm?.masterFormGroup;
                if (!fg) return;
                data.choferes.forEach((chofer: any, index: number) => {
                    fg.patchValue({
                        [`nombreChofer_${index}`]: chofer.nombre || '',
                        [`apellidoPaternoChofer_${index}`]: chofer.apellido_paterno || '',
                        [`apellidoMaternoChofer_${index}`]: chofer.apellido_materno || '',
                        [`curpChofer_${index}`]: chofer.curp || '',
                        [`telefonoChofer_${index}`]: chofer.telefono || '',
                        [`correoChofer_${index}`]: chofer.correo || '',
                        [`licenciaChofer_${index}`]: chofer.licencia || ''
                    });
                });
            }, 0);
        }

        // 🔹 STEP 5 - DOCUMENTOS (opcional)
        if (data.documentos) {
            form.patchValue({
                documentoIne: data.documentos.ine || null,
                documentoConcesion: data.documentos.concesion || null,
                documentoCurp: data.documentos.curp || null,
                documentoComprobante: data.documentos.comprobante || null,
                documentoFactura: data.documentos.factura || null,
                documentoCompraVenta: data.documentos.compra_venta || null
            });
        }
    }

    ngOnDestroy() {
        // No hacer nada especial con el layout aquí
    }

    onFilesSelected(files: File[], controlName: string) {
        if (files && files.length > 0) {
            if (this.stepperForm && this.stepperForm.masterFormGroup) {
                this.stepperForm.masterFormGroup.get(controlName)?.setValue(files[0]);
            }
            const index = this.documentosRequeridos.findIndex(d => d.controlName === controlName);
            if (index >= this.documentoActualIndex && this.documentoActualIndex < this.documentosRequeridos.length) {
                this.documentoActualIndex = index + 1;
            }
            this.evaluarSiguienteDocumento();
        }
    }

    private evaluarSiguienteDocumento() {
        const form = this.stepperForm?.masterFormGroup;
        if (!form) return;

        while (this.documentoActualIndex < this.documentosRequeridos.length) {
            const currentDoc = this.documentosRequeridos[this.documentoActualIndex];
            const control = form.get(currentDoc.controlName);

            // Si el documento es opcional, avanzamos el índice para mostrar el siguiente
            if (control && !control.hasValidator(Validators.required)) {
                this.documentoActualIndex++;
            } else {
                break;
            }
        }
    }

    reemplazarDocumento(controlName: string) {
        if (this.stepperForm && this.stepperForm.masterFormGroup) {
            this.stepperForm.masterFormGroup.get(controlName)?.setValue(null);
        }
    }

    onFileError(error: string) {
        console.error('Error al subir archivo:', error);
    }

    selectedCpId: number | null = null;
    localidadesOptions: any[] = [];
    coloniasOptions: any[] = [];

    // ==========================================
    // MÉTODO REFACTORIZADO PARA EL CÓDIGO POSTAL
    // ==========================================
    onCPSelected(cpData: any) {
        const form = this.stepperForm?.masterFormGroup;
        if (!form) return;

        // Regla 6: Si el CP queda vacío, limpiamos todos los dependientes y habilitamos
        if (!cpData) {
            this.isMunicipioDistritoLocked = false; // Desbloqueamos los campos visualmente
            this.showCatalogos = false; // Apagamos selects hijos para limpiar su caché interno
            this.cdr.detectChanges();

            form.patchValue({
                municipio: '',
                distrito: '',
                colonia: '',
                localidadId: ''
            }, { emitEvent: true });

            this.localidadesOptions = [];
            this.coloniasOptions = [];
            this.selectedCpId = null;

            this.showCatalogos = true; // Prendemos selects limpios
            this.cdr.detectChanges();
            return;
        }

        // 1. Guardar valores actuales por si coinciden con los nuevos catálogos (Autocompletado/Edición)
        const previousLocVal = form.get('localidadId')?.value;
        const previousColVal = form.get('colonia')?.value;

        // 2. Apagar componentes dependientes para destruir el caché/estado "pegado"
        this.showCatalogos = false;
        this.cdr.detectChanges();

        this.localidadesOptions = [];
        this.coloniasOptions = [];

        this.selectDataService.getById('codigos-postales', cpData.id).subscribe({
            next: (fullCpData: any) => {
                if (!fullCpData) {
                    this.showCatalogos = true;
                    this.cdr.detectChanges();
                    return;
                }

                // Soportamos estructura plana y anidada
                this.selectedCpId = fullCpData.codigoPostal?.id || fullCpData.id;
                const municipioId = fullCpData.municipio?.id;
                const distritoId = fullCpData.distrito?.id || fullCpData.municipio?.distrito?.id;

                // Regla 1 y 2: Auto-rellenar y bloquear visualmente Municipio/Distrito
                if (municipioId || distritoId) {
                    form.patchValue({
                        municipio: municipioId || form.get('municipio')?.value,
                        distrito: distritoId || form.get('distrito')?.value
                    }, { emitEvent: true });

                    this.isMunicipioDistritoLocked = true; // Bloquea el HTML sin sacarlos del form.value
                }

                // Regla 4 y 5: Obtener los nuevos catálogos de colonias y localidades
                this.localidadesOptions = (fullCpData.catalogos?.localidades || fullCpData.municipio?.localidades || []).map((l: any) => ({
                    id: l.id,
                    name: l.nombre
                }));

                this.coloniasOptions = (fullCpData.catalogos?.colonias || fullCpData.colonias || []).map((c: any) => ({
                    id: c.id,
                    name: c.nombre
                }));

                // 3. Volver a montar los componentes visuales con los catálogos vacíos y limpios
                this.showCatalogos = true;
                this.cdr.detectChanges();

                // 4. Determinar qué valor auto-seleccionar y parchar el formulario
                setTimeout(() => {
                    // Verificamos si los valores que estaban guardados antes de cambiar de CP existen en los nuevos arreglos
                    const locExists = this.localidadesOptions.find(opt => opt.id === previousLocVal);
                    const colExists = this.coloniasOptions.find(opt => opt.id === previousColVal);

                    // Si existe lo retenemos, si no (porque el usuario cambió a un CP distinto), auto-seleccionamos el primero de la lista
                    const nextLocVal = locExists ? previousLocVal : (this.localidadesOptions.length > 0 ? this.localidadesOptions[0].id : '');
                    const nextColVal = colExists ? previousColVal : (this.coloniasOptions.length > 0 ? this.coloniasOptions[0].id : '');

                    form.patchValue({
                        localidadId: nextLocVal,
                        colonia: nextColVal
                    }, { emitEvent: true });

                    // Ajustar validadores dinámicos según si el catálogo vino vacío o lleno
                    const localidadCtrl = form.get('localidadId');
                    if (localidadCtrl) {
                        if (this.localidadesOptions.length === 0) {
                            localidadCtrl.clearValidators();
                            if (this.validationMap['localidadId']) this.validationMap['localidadId'].required = false;
                        } else {
                            localidadCtrl.setValidators([Validators.required]);
                            if (this.validationMap['localidadId']) this.validationMap['localidadId'].required = true;
                        }
                        localidadCtrl.updateValueAndValidity();
                    }

                    const coloniaCtrl = form.get('colonia');
                    if (coloniaCtrl) {
                        if (this.coloniasOptions.length === 0) {
                            coloniaCtrl.clearValidators();
                            if (this.validationMap['colonia']) this.validationMap['colonia'].required = false;
                        } else {
                            coloniaCtrl.setValidators([Validators.required]);
                            if (this.validationMap['colonia']) this.validationMap['colonia'].required = true;
                        }
                        coloniaCtrl.updateValueAndValidity();
                    }

                    this.validationMap = { ...this.validationMap };
                    this.cdr.detectChanges();
                }, 50);
            },
            error: (err) => {
                console.error('Error al cargar detalles del CP:', err);
                this.isMunicipioDistritoLocked = false;
                this.showCatalogos = true;
                this.cdr.detectChanges();
            }
        });
    }

    selectedOrganizacionNombre: string = '';
    selectedOrganizacionId: number | null = null;

    togglePropietarioEsChofer(valor: boolean) {
        this.propietarioEsChofer = valor;
        const form = this.stepperForm?.masterFormGroup;
        if (!form) return;

        if (this.propietarioEsChofer) {
            this.isChoferHabilitado[0] = true;
            this.sincronizarDatosPropietario();
        } else {
            // Limpiar datos si se desactiva
            form.patchValue({
                nombreChofer_0: '',
                apellidoPaternoChofer_0: '',
                apellidoMaternoChofer_0: '',
                curpChofer_0: '',
                telefonoChofer_0: '',
                correoChofer_0: '',
                licenciaChofer_0: ''
            });
            this.isChoferHabilitado[0] = false;
            this.isChoferReadonly[0] = false;
            this.isLicenciaReadonly[0] = false;
        }
    }

    sincronizarDatosPropietario() {
        if (!this.propietarioEsChofer || !this.stepperForm) return;

        const form = this.stepperForm.masterFormGroup;

        let licenciaNum = '';
        if (this.personaEncontradaModal?.chofer?.licencia && this.personaEncontradaModal.chofer.licencia.length > 0) {
            licenciaNum = this.personaEncontradaModal.chofer.licencia[0].numero_licencia || '';
        }

        this.isLicenciaReadonly[0] = licenciaNum !== '';

        if (licenciaNum === '') {
            licenciaNum = form.get('licenciaChofer_0')?.value || '';
        }

        // Usamos setTimeout para asegurar que Angular detecte el cambio de estado de los inputs
        setTimeout(() => {
            form.patchValue({
                nombreChofer_0: form.get('nombre')?.value || '',
                apellidoPaternoChofer_0: form.get('apellidoPaterno')?.value || '',
                apellidoMaternoChofer_0: form.get('apellidoMaterno')?.value || '',
                curpChofer_0: form.get('curp')?.value || '',
                telefonoChofer_0: form.get('telefono')?.value || '',
                correoChofer_0: form.get('correo')?.value || '',
                licenciaChofer_0: licenciaNum
            });
            this.cdr.detectChanges();
        }, 0);
    }

    onOrganizacionSelected(orgData: any) {
        if (!this.stepperForm) return;
        const form = this.stepperForm.masterFormGroup;

        // 1. Reset total e inmediato de estados para forzar a Angular a limpiar el DOM
        this.isOrganizacionReadonly = false;
        this.isNuevaOrganizacion = false;

        form.patchValue({
            nombrePropietario: '',
            telefonoOrganizacion: '',
            correoOrganizacion: ''
        }, { emitEvent: true });

        if (!orgData) {
            this.showOrganizacionFields = false;
            this.selectedOrganizacionNombre = '';
            this.selectedOrganizacionId = null;
            this.cdr.detectChanges();
            return;
        }

        // 2. Usamos un micro-timeout para asegurar que la limpieza se procese antes de la nueva carga
        this.showOrganizacionFields = true;
        this.selectedOrganizacionNombre = orgData.nombre || '';
        this.selectedOrganizacionId = orgData.id || null;

        setTimeout(() => {
            const nombreProp = orgData.nombre_propietario || orgData.nombrePropietario || '';
            const tieneDatos = !!(nombreProp || orgData.telefono || orgData.email);

            // Aplicamos los nuevos datos y el estado de solo lectura al final
            form.patchValue({
                nombrePropietario: nombreProp,
                telefonoOrganizacion: orgData.telefono || '',
                correoOrganizacion: orgData.email || ''
            });

            this.isOrganizacionReadonly = tieneDatos;

            // Si la organización no tiene datos, hacemos los campos opcionales
            const isOptional = !tieneDatos;
            const orgFields = ['nombrePropietario', 'telefonoOrganizacion', 'correoOrganizacion'];

            orgFields.forEach(field => {
                const ctrl = form.get(field);
                if (ctrl) {
                    if (isOptional) {
                        ctrl.clearValidators();
                        // Mantenemos validaciones de formato, pero quitamos required
                        if (field === 'telefonoOrganizacion') ctrl.setValidators([Validators.pattern(/^\d{10}$/)]);
                        if (field === 'correoOrganizacion') ctrl.setValidators([Validators.email]);
                        if (this.validationMap[field]) this.validationMap[field].required = false;
                    } else {
                        if (field === 'nombrePropietario') ctrl.setValidators([Validators.required]);
                        if (field === 'telefonoOrganizacion') ctrl.setValidators([Validators.required, Validators.pattern(/^\d{10}$/)]);
                        if (field === 'correoOrganizacion') ctrl.setValidators([Validators.required, Validators.email]);
                        if (this.validationMap[field]) this.validationMap[field].required = true;
                    }
                    ctrl.updateValueAndValidity();
                }
            });
            this.validationMap = { ...this.validationMap };

            this.cdr.detectChanges();
        }, 0);
    }

    onOrganizacionCreated(name: string) {
        if (!this.stepperForm) return;
        const form = this.stepperForm.masterFormGroup;

        // Limpiamos todo para que el usuario capture desde cero
        this.showOrganizacionFields = true;
        this.isOrganizacionReadonly = false;
        this.isNuevaOrganizacion = true;
        this.selectedOrganizacionNombre = ''; // No ponemos el nombre del buscador
        this.selectedOrganizacionId = null;

        form.patchValue({
            nombreOrganizacion: '',
            nombrePropietario: '',
            telefonoOrganizacion: '',
            correoOrganizacion: ''
        });

        // Al crear una nueva organización, los campos deben ser obligatorios
        const orgFields = ['nombrePropietario', 'telefonoOrganizacion', 'correoOrganizacion'];
        orgFields.forEach(field => {
            const ctrl = form.get(field);
            if (ctrl) {
                if (field === 'nombrePropietario') ctrl.setValidators([Validators.required]);
                if (field === 'telefonoOrganizacion') ctrl.setValidators([Validators.required, Validators.pattern(/^\d{10}$/)]);
                if (field === 'correoOrganizacion') ctrl.setValidators([Validators.required, Validators.email]);
                if (this.validationMap[field]) this.validationMap[field].required = true;
                ctrl.updateValueAndValidity();
            }
        });
        this.validationMap = { ...this.validationMap };

        this.cdr.detectChanges();
    }

    private getChoferValidation(index: number) {
        return {
            [`nombreChofer_${index}`]: { required: true, onlyLetters: true },
            [`apellidoPaternoChofer_${index}`]: { required: true, onlyLetters: true },
            [`apellidoMaternoChofer_${index}`]: { minLength: 2, onlyLetters: true },
            [`curpChofer_${index}`]: {
                required: true,
                minLength: 18,
                maxLength: 18,
                pattern: /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/i,
                messages: {
                    required: 'El CURP es obligatorio',
                    minLength: 'El CURP debe tener exactamente 18 caracteres',
                    maxLength: 'El CURP debe tener exactamente 18 caracteres',
                    pattern: 'El formato del CURP es inválido'
                }
            },
            [`telefonoChofer_${index}`]: { required: true, onlyNumbers: true, maxLength: 10, minLength: 10 },
            [`correoChofer_${index}`]: { required: true, email: true },
            [`licenciaChofer_${index}`]: { required: true }
        };
    }

    private getChoferSchema(index: number) {
        return {
            [`nombreChofer_${index}`]: ['', Validators.required],
            [`apellidoPaternoChofer_${index}`]: ['', Validators.required],
            [`apellidoMaternoChofer_${index}`]: [''],
            [`curpChofer_${index}`]: ['', [Validators.required, Validators.pattern(
                /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/i
            ), Validators.minLength(18), Validators.maxLength(18)]],
            [`telefonoChofer_${index}`]: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
            [`correoChofer_${index}`]: ['', [Validators.required, Validators.email]],
            [`licenciaChofer_${index}`]: ['', Validators.required]
        };
    }

    agregarChofer() {
        if (this.choferes.length < 5) {
            const nuevoIndice = Math.max(...this.choferes) + 1;
            this.choferes.push(nuevoIndice);
            this.isChoferReadonly[nuevoIndice] = false;
            this.isChoferHabilitado[nuevoIndice] = false;
            this.isLicenciaReadonly[nuevoIndice] = false;

            // Actualizar el mapa de validación
            this.validationMap = { ...this.validationMap, ...this.getChoferValidation(nuevoIndice) };

            // Actualizar el esquema de forma inmutable para disparar OnChanges correctamente
            const updatedStep4 = { ...this.formSchema['step4'], ...this.getChoferSchema(nuevoIndice) };
            this.formSchema = {
                ...this.formSchema,
                step4: updatedStep4
            };
        }
    }

    buscarChoferPorCurp(curp: string, index: number) {
        if (!curp || curp.length < 18) return;

        const form = this.stepperForm?.masterFormGroup;
        if (!form) return;

        // Si es propietario sincronizado no buscar
        if (index === 0 && this.propietarioEsChofer) return;

        // Limpiar campos antes de buscar
        form.patchValue({
            [`nombreChofer_${index}`]: '',
            [`apellidoPaternoChofer_${index}`]: '',
            [`apellidoMaternoChofer_${index}`]: '',
            [`telefonoChofer_${index}`]: '',
            [`correoChofer_${index}`]: '',
            [`licenciaChofer_${index}`]: ''
        });

        // Bloquear campos mientras busca
        this.isChoferHabilitado[index] = false;
        this.isChoferReadonly[index] = false;
        this.isLicenciaReadonly[index] = false;

        this.personaService.findByCurp(curp.toUpperCase()).subscribe({
            next: (persona) => {

                if (persona) {

                    const licenciaNum =
                        (persona.chofer?.licencia &&
                            persona.chofer.licencia.length > 0)
                            ? persona.chofer.licencia[0].numero_licencia
                            : '';

                    form.patchValue({
                        [`nombreChofer_${index}`]: persona.nombre,
                        [`apellidoPaternoChofer_${index}`]: persona.apellidoPaterno,
                        [`apellidoMaternoChofer_${index}`]: persona.apellidoMaterno || '',
                        [`telefonoChofer_${index}`]: persona.telefono,
                        [`correoChofer_${index}`]: persona.email,
                        [`licenciaChofer_${index}`]: licenciaNum
                    });

                    // Habilitar y dejar readonly
                    this.isChoferHabilitado[index] = true;
                    this.isChoferReadonly[index] = true;
                    this.isLicenciaReadonly[index] = licenciaNum !== '';

                    this.notificationService.showSuccess(
                        'Persona encontrada',
                        `Se cargaron los datos de ${persona.nombre}`
                    );
                }
            },

            error: (err) => {

                // Permanece bloqueado hasta decidir en modal
                this.isChoferHabilitado[index] = false;
                this.isChoferReadonly[index] = false;

                if (err.status === 404 || err.error?.statusCode === 404) {

                    this.choferNoEncontradoIndex = index;

                    if (this.modalChoferNotFound) {
                        this.modalChoferNotFound.open();
                    }
                }
            }
        });
    }

    rellenarManualmenteChofer() {
        if (this.choferNoEncontradoIndex !== -1) {
            this.isChoferHabilitado[this.choferNoEncontradoIndex] = true;
            this.isChoferReadonly[this.choferNoEncontradoIndex] = false;
        }
        if (this.modalChoferNotFound) {
            this.modalChoferNotFound.close();
        }
    }

    removerChofer(indexInArray: number) {
        if (this.choferes.length > 1) {
            const index = this.choferes[indexInArray];
            this.choferes.splice(indexInArray, 1);

            delete this.validationMap[`nombreChofer_${index}`];
            delete this.validationMap[`apellidoPaternoChofer_${index}`];
            delete this.validationMap[`apellidoMaternoChofer_${index}`];
            delete this.validationMap[`curpChofer_${index}`];
            delete this.validationMap[`telefonoChofer_${index}`];
            delete this.validationMap[`correoChofer_${index}`];
            delete this.validationMap[`licenciaChofer_${index}`];

            delete this.formSchema['step4'][`nombreChofer_${index}`];
            delete this.formSchema['step4'][`apellidoPaternoChofer_${index}`];
            delete this.formSchema['step4'][`apellidoMaternoChofer_${index}`];
            delete this.formSchema['step4'][`curpChofer_${index}`];
            delete this.formSchema['step4'][`telefonoChofer_${index}`];
            delete this.formSchema['step4'][`correoChofer_${index}`];
            delete this.formSchema['step4'][`licenciaChofer_${index}`];

            this.validationMap = { ...this.validationMap };
            this.formSchema['step4'] = { ...this.formSchema['step4'] };
            this.formSchema = { ...this.formSchema };
        }
    }

    handleBeforeNextStep = (currentIndex: number): Promise<boolean> => {
        return new Promise((resolve) => {
            // Index 2 is Step 3 (Vehículo)
            if (currentIndex === 2) {
                const form = this.stepperForm?.masterFormGroup;
                if (!form) {
                    resolve(true);
                    return;
                }
                const payload = {
                    placa: form.get('placa')?.value?.toUpperCase() || '',
                    numero_serie: form.get('serie')?.value?.toUpperCase() || '',
                    numero_motor: form.get('numeroMotor')?.value || ''
                };
                
                this.registroService.validarUnicidadVehiculo(payload).subscribe({
                    next: () => resolve(true),
                    error: (err) => {
                        if (err.status === 409 && err.error?.data) {
                            this.conflictData = err.error.data;
                            if (this.modalConflict) this.modalConflict.open();
                        } else {
                            this.notificationService.showError('Error', 'No se pudo validar el vehículo.');
                        }
                        resolve(false); // Prevents moving to next step
                    }
                });
            } else {
                resolve(true);
            }
        });
    };

    onStepChange(event: any) {
        this.currentStep = event.index + 1;
        if (this.currentStep === 4 && this.propietarioEsChofer) {
            this.sincronizarDatosPropietario();
        }
        if (this.currentStep === 5) {
            this.actualizarDocumentosRequeridos();
        }
    }

    private actualizarDocumentosRequeridos() {
        const isUnicoDueno = this.stepperForm.masterFormGroup.get('unicoDueno')?.value;
        const form = this.stepperForm.masterFormGroup;

        if (this.propietarioExistente) {
            // Si el propietario existe, solo pedimos factura y compra-venta.
            this.documentosRequeridos = [
                { id: 'factura', title: 'Factura del Nuevo Vehículo', controlName: 'documentoFactura' }
            ];

            // Limpiamos los validadores de los docs del propietario
            form.get('documentoIne')?.clearValidators();
            form.get('documentoIne')?.updateValueAndValidity();
            form.get('documentoConcesion')?.clearValidators();
            form.get('documentoConcesion')?.updateValueAndValidity();
            form.get('documentoCurp')?.clearValidators();
            form.get('documentoCurp')?.updateValueAndValidity();
            form.get('documentoComprobante')?.clearValidators();
            form.get('documentoComprobante')?.updateValueAndValidity();

        } else {
            this.documentosRequeridos = [
                { id: 'ine', title: 'Identificación Oficial (INE)', controlName: 'documentoIne' },
                { id: 'concesion', title: 'Concesión (Opcional)', controlName: 'documentoConcesion' },
                { id: 'curp', title: 'CURP', controlName: 'documentoCurp' },
                { id: 'comprobante', title: 'Comprobante de Domicilio', controlName: 'documentoComprobante' },
                { id: 'factura', title: 'Factura', controlName: 'documentoFactura' }
            ];
        }

        const controlCompraVenta = form.get('documentoCompraVenta');

        if (isUnicoDueno === false) {
            this.documentosRequeridos.push({ id: 'compra_venta', title: 'Comprobante de Compra - Venta', controlName: 'documentoCompraVenta' });
            controlCompraVenta?.setValidators([Validators.required]);
        } else {
            controlCompraVenta?.clearValidators();
        }
        controlCompraVenta?.updateValueAndValidity();
        this.evaluarSiguienteDocumento();
    }

    iniciarNuevoPropietario() {
        this.isProceedingToForm = true;
        this.isInitialSetupDone = true;
        if (this.modalBuscarPropietario) {
            this.modalBuscarPropietario.close();
        }
    }

    onModalClose() {
        if (!this.isProceedingToForm) {
            this.onCancel();
        }
    }

    buscarPropietarioInit() {
        if (this.curpBusquedaInit) {
            this.curpBusquedaInit = this.curpBusquedaInit.trim();
        }

        if (!this.curpBusquedaInit || this.curpBusquedaInit.length !== 18) {
            this.searchPropietarioError = true;
            return;
        }

        this.isSearchingPropietario = true;
        this.searchPropietarioError = false;
        this.personaNoEncontradaModal = false;

        this.personaService.findPropietarioByCurp(this.curpBusquedaInit.toUpperCase()).subscribe({
            next: (persona) => {
                this.isSearchingPropietario = false;
                if (persona) {
                    this.personaEncontradaModal = persona;
                    this.isPropietarioModal = !!persona.propietario?.id;
                }
            },
            error: (err) => {
                this.isSearchingPropietario = false;
                if (err.status === 404 || err.error?.statusCode === 404) {
                    this.personaNoEncontradaModal = true;
                } else {
                    this.searchPropietarioError = true;
                    this.notificationService.showError('Error', 'Ocurrió un error al buscar al propietario.');
                }
            }
        });
    }

    autocompletarYContinuar() {
        const persona = this.personaEncontradaModal;
        this.isProceedingToForm = true;
        this.isInitialSetupDone = true;
        this.propietarioExistente = true;
        this.propietarioId = persona.propietario?.id;

        if (this.modalBuscarPropietario) {
            this.modalBuscarPropietario.close();
        }

        // Asegurarnos de que el formulario ya se renderizó
        setTimeout(() => {
            const form = this.stepperForm?.masterFormGroup;
            if (form) {
                form.patchValue({
                    nombre: persona.nombre || '',
                    apellidoPaterno: persona.apellidoPaterno || '',
                    apellidoMaterno: persona.apellidoMaterno || '',
                    curp: persona.curp || '',
                    telefono: persona.telefono || '',
                    correo: persona.email || '',
                    nuc: persona.propietario?.nuc || '',
                    // Direccion
                    cp: persona.direccion?.cpId || '',
                    municipio: persona.direccion?.municipioId || '',
                    // El distrito se auto-rellenará al cargar el CP si usamos onCPSelected, o lo dejamos así
                    calle: persona.direccion?.calle || '',
                    numeroExterior: persona.direccion?.numero_exterior || '',
                    numeroInterior: persona.direccion?.numero_interior || '',
                    localidadId: persona.direccion?.localidadId || '',
                    colonia: persona.direccion?.coloniaId || '',
                    // Organizacion
                    nombreOrganizacion: persona.propietario?.organizacion?.id || '',
                    nombrePropietario: persona.propietario?.organizacion?.nombre_propietario || '',
                    telefonoOrganizacion: persona.propietario?.organizacion?.telefono || '',
                    correoOrganizacion: persona.propietario?.organizacion?.email || ''
                });

                // Pre-cargar las opciones con los valores guardados para asegurar que se visualicen
                if (persona.direccion?.localidadId) {
                    this.localidadesOptions = [{ id: persona.direccion.localidadId, name: persona.direccion.localidad }];
                }
                if (persona.direccion?.coloniaId) {
                    this.coloniasOptions = [{ id: persona.direccion.coloniaId, name: persona.direccion.colonia }];
                }

                // Deshabilitar TODOS los campos del paso 1 (Propietario) y paso 2 (Organización)
                // porque ya existen en la base de datos y no necesitamos re-validarlos
                const step1Fields = ['nombre', 'apellidoPaterno', 'apellidoMaterno', 'curp', 'telefono', 'correo', 'nuc', 'modalidad', 'calle', 'numeroExterior', 'numeroInterior', 'cp', 'municipio', 'distrito', 'localidadId', 'colonia'];
                const step2Fields = ['nombreOrganizacion', 'nombrePropietario', 'telefonoOrganizacion', 'correoOrganizacion'];

                [...step1Fields, ...step2Fields].forEach(field => {
                    form.get(field)?.disable({ emitEvent: false });
                });

                // Forzar la selección del CP para que el form sepa el ID exacto
                const cpValue = persona.direccion?.cpId;
                if (cpValue) {
                    this.selectedCpId = cpValue;
                    // Simular el evento onCPSelected si trajimos toda la info del backend
                    this.onCPSelected({
                        id: cpValue,
                        municipio: {
                            id: persona.direccion.municipioId
                        }
                    });
                }

                // Asegurarnos que la organización también se visualice
                const org = persona.propietario?.organizacion;
                if (org && org.id) {
                    this.selectedOrganizacionNombre = org.nombre || '';
                    this.selectedOrganizacionId = org.id;
                    this.isOrganizacionReadonly = true;
                    this.showOrganizacionFields = true;
                }

                // Avanzar directamente al Paso 3 (Índice 2) que es "Vehículo"
                this.stepperForm.allowStepNavigation = true;
                this.stepperForm.goToStep(2);
                this.stepperForm.allowStepNavigation = false; // RESTAURAR para prevenir navegación manual
            }
        }, 50);

        this.notificationService.showSuccess('Propietario encontrado', 'Los datos han sido precargados. Procede a registrar el nuevo vehículo.');
    }

    registrarComoPropietario() {
        const persona = this.personaEncontradaModal;
        this.isProceedingToForm = true;
        this.isInitialSetupDone = true;
        this.propietarioExistente = false;
        this.propietarioId = null;

        if (this.modalBuscarPropietario) {
            this.modalBuscarPropietario.close();
        }

        setTimeout(() => {
            const form = this.stepperForm?.masterFormGroup;
            if (form) {
                form.patchValue({
                    nombre: persona.nombre || '',
                    apellidoPaterno: persona.apellidoPaterno || '',
                    apellidoMaterno: persona.apellidoMaterno || '',
                    curp: persona.curp || '',
                    telefono: persona.telefono || '',
                    correo: persona.email || '',
                    // Dirección
                    cp: persona.direccion?.cpId || '',
                    municipio: persona.direccion?.municipioId || '',
                    calle: persona.direccion?.calle || '',
                    numeroExterior: persona.direccion?.numero_exterior || '',
                    numeroInterior: persona.direccion?.numero_interior || '',
                    localidadId: persona.direccion?.localidadId || '',
                    colonia: persona.direccion?.coloniaId || '',
                });

                if (persona.direccion?.localidadId) {
                    this.localidadesOptions = [{ value: persona.direccion.localidadId, label: persona.direccion.localidad }];
                }
                if (persona.direccion?.coloniaId) {
                    this.coloniasOptions = [{ value: persona.direccion.coloniaId, label: persona.direccion.colonia }];
                }
                const cpValue = persona.direccion?.cpId;
                if (cpValue) {
                    this.selectedCpId = cpValue;
                    this.onCPSelected({ id: cpValue, municipio: { id: persona.direccion.municipioId } });
                }

                // Vamos al paso 1 (Propietario) para que actualice la organización en el paso 2
                this.stepperForm.allowStepNavigation = true;
                this.stepperForm.goToStep(0);
                this.stepperForm.allowStepNavigation = false; // RESTAURAR para prevenir navegación manual
            }
        }, 50);

        this.notificationService.showInfo('Datos precargados', 'Se han precargado los datos de la persona. Regístrala como propietario.');
    }

    cancelarBusquedaModal() {
        this.personaEncontradaModal = null;
        this.personaNoEncontradaModal = false;
        this.curpBusquedaInit = '';
        this.searchPropietarioError = false;
    }

    onSubmit(formData: any) {
        // REGLA 7: Asegurar que los datos de Municipio, Distrito, Localidad y Colonia
        // se incluyan en el payload para enviarse al backend.
        if (this.stepperForm?.masterFormGroup) {
            const rawForm = this.stepperForm.masterFormGroup.getRawValue();
            formData.municipio = rawForm.municipio;
            formData.distrito = rawForm.distrito;
            formData.localidadId = rawForm.localidadId;
            formData.colonia = rawForm.colonia;
            formData.cp = rawForm.cp;
        }

        this.isLoading = true;

        // 1. Mapear Choferes
        const choferesAEnviar = this.choferes.map((indice) => ({
            persona: {
                nombre: formData[`nombreChofer_${indice}`] || '',
                apellidoPaterno: formData[`apellidoPaternoChofer_${indice}`] || '',
                apellidoMaterno: formData[`apellidoMaternoChofer_${indice}`] || '',
                curp: formData[`curpChofer_${indice}`] ? formData[`curpChofer_${indice}`].toUpperCase() : '',
                telefono: String(formData[`telefonoChofer_${indice}`] || ''),
                email: formData[`correoChofer_${indice}`] || '',
                direccion: {
                    calle: formData.calle,
                    numeroExterior: String(formData.numeroExterior || ''),
                    numeroInterior: formData.numeroInterior || '',
                    codigoPostal: String(this.selectedCpId || ''),
                    localidadId: Number(formData.localidadId) || 0,
                    colonia: Number(formData.colonia) || 0
                }
            },
            licencia: [
                {
                    numero_licencia: String(formData[`licenciaChofer_${indice}`] || ''),
                    tipo_licencia: 'A',
                    fecha_vigencia: new Date().toISOString()
                }
            ]
        }));

        // 2. Mapear Archivos (Solo si existen en el formulario)
        const archivosDto = [];
        if (formData.documentoIne) archivosDto.push({ nombre: 'INE', folio_carpeta: '001', tipo: 'INE' });
        if (formData.documentoConcesion) archivosDto.push({ nombre: 'CONCESION', folio_carpeta: '001', tipo: 'CONCESION' });
        if (formData.documentoCurp) archivosDto.push({ nombre: 'CURP', folio_carpeta: '001', tipo: 'CURP' });
        if (formData.documentoComprobante) archivosDto.push({ nombre: 'COMPROBANTE', folio_carpeta: '001', tipo: 'COMPROBANTE' });
        if (formData.documentoFactura) archivosDto.push({ nombre: 'FACTURA', folio_carpeta: '001', tipo: 'FACTURA' });
        if (formData.documentoCompraVenta) archivosDto.push({ nombre: 'COMPRA_VENTA', folio_carpeta: '001', tipo: 'COMPRA_VENTA' });

        // 3. Recolectar archivos físicos para enviar como FormData
        const archivosFisicos: File[] = [];
        if (formData.documentoIne instanceof File) archivosFisicos.push(formData.documentoIne);
        if (formData.documentoConcesion instanceof File) archivosFisicos.push(formData.documentoConcesion);
        if (formData.documentoCurp instanceof File) archivosFisicos.push(formData.documentoCurp);
        if (formData.documentoComprobante instanceof File) archivosFisicos.push(formData.documentoComprobante);
        if (formData.documentoFactura instanceof File) archivosFisicos.push(formData.documentoFactura);
        if (formData.documentoCompraVenta instanceof File) archivosFisicos.push(formData.documentoCompraVenta);

        // 4. Crear Payload con la estructura exacta del servidor

        // Si el propietario ya existe, usamos el nuevo endpoint de creación de vehículo
        if (this.propietarioExistente && this.propietarioId) {
            const payload = {
                propietario: this.propietarioId,
                vehiculo: {
                    placa: { placa: typeof formData.placa === 'string' ? formData.placa.toUpperCase() : (formData.placa || '') },
                    modelo: Number(formData.modelo),
                    numero_serie: typeof formData.serie === 'string' ? formData.serie.toUpperCase() : formData.serie,
                    numero_motor: formData.numeroMotor,
                    color: formData.color,
                    unicoDueno: formData.unicoDueno === true || formData.unicoDueno === 'true' || formData.unicoDueno === 'si',
                    sitioId: Number(formData.sitio),
                    marcaId: Number(formData.marca)
                },
                choferes: choferesAEnviar,
                archivosDto: archivosDto
            };

            this.registroService.createVehiculo(payload, archivosFisicos).subscribe({
                next: (res) => {
                    this.isLoading = false;
                    this.notificationService.showSuccess(
                        '¡Vehículo registrado!',
                        'El nuevo vehículo se ha vinculado al propietario correctamente.'
                    );
                    this.router.navigate(['/dashboard']);
                },
                error: (err) => {
                    this.isLoading = false;
                    if (err.status === 409 && err.error?.data) {
                        this.conflictData = err.error.data;
                        if (this.modalConflict) this.modalConflict.open();
                    } else {
                        this.notificationService.showError('Error al registrar', 'No se pudo vincular el vehículo.');
                    }
                }
            });
            return;
        }

        // Si es un propietario nuevo, usamos el endpoint original
        const direccionPropietario = {
            calle: formData.calle,
            numeroExterior: String(formData.numeroExterior || ''),
            numeroInterior: formData.numeroInterior || '',
            codigoPostal: String(this.selectedCpId || ''),
            localidadId: Number(formData.localidadId) || 0,
            colonia: Number(formData.colonia) || 0
        };

        const organizacionPayload: any = {
            nombre: this.selectedOrganizacionNombre || formData.nombreOrganizacion,
            direccion: direccionPropietario
        };

        if (this.selectedOrganizacionId) {
            organizacionPayload.id = Number(this.selectedOrganizacionId);
        }
        if (formData.nombrePropietario) {
            organizacionPayload.nombre_propietario = formData.nombrePropietario;
        }
        if (formData.telefonoOrganizacion) {
            organizacionPayload.telefono = String(formData.telefonoOrganizacion);
        }
        if (formData.correoOrganizacion) {
            organizacionPayload.email = formData.correoOrganizacion;
        }

        const payload: CreateRegistroDto = {
            propietario: {
                nuc: formData.nuc,
                modalidadId: Number(formData.modalidad),
                persona: {
                    nombre: formData.nombre,
                    apellidoPaterno: formData.apellidoPaterno,
                    apellidoMaterno: formData.apellidoMaterno,
                    curp: formData.curp ? formData.curp.toUpperCase() : '',
                    telefono: String(formData.telefono || ''),
                    email: formData.correo,
                    direccion: direccionPropietario
                }
            },
            vehiculo: {
                placa: { placa: typeof formData.placa === 'string' ? formData.placa.toUpperCase() : (formData.placa || '') },
                modelo: Number(formData.modelo),
                numero_serie: typeof formData.serie === 'string' ? formData.serie.toUpperCase() : formData.serie,
                numero_motor: formData.numeroMotor,
                color: formData.color || undefined,
                unicoDueno: formData.unicoDueno === true || formData.unicoDueno === 'true' || formData.unicoDueno === 'si',
                sitioId: Number(formData.sitio) || undefined,
                marcaId: Number(formData.marca)
            },
            choferes: choferesAEnviar,
            archivosDto: archivosDto,
            organizacion: organizacionPayload
        };

        // 5. Enviar al servidor (DTO + Archivos físicos)
        let request;
        if (this.isEditMode && this.editRegistroId) {
            // Lógica de edición: el backend espera un Record de documentos con status
            const documentosPendientes: Record<string, { file: File; status: "nuevo" | "reemplazado"; message: string }> = {};

            if (formData.documentoIne instanceof File) documentosPendientes['ine'] = { file: formData.documentoIne, status: 'reemplazado', message: 'INE actualizado' };
            if (formData.documentoConcesion instanceof File) documentosPendientes['concesion'] = { file: formData.documentoConcesion, status: 'reemplazado', message: 'Concesión actualizada' };
            if (formData.documentoCurp instanceof File) documentosPendientes['curp'] = { file: formData.documentoCurp, status: 'reemplazado', message: 'CURP actualizado' };
            if (formData.documentoComprobante instanceof File) documentosPendientes['comprobante'] = { file: formData.documentoComprobante, status: 'reemplazado', message: 'Comprobante actualizado' };
            if (formData.documentoFactura instanceof File) documentosPendientes['factura'] = { file: formData.documentoFactura, status: 'reemplazado', message: 'Factura actualizada' };
            if (formData.documentoCompraVenta instanceof File) documentosPendientes['compra_venta'] = { file: formData.documentoCompraVenta, status: 'reemplazado', message: 'Compra-Venta actualizado' };

            request = this.registroService.updateRegistro(Number(this.editRegistroId), payload, documentosPendientes);
        } else {
            // Lógica de creación original
            request = this.registroService.create(payload, archivosFisicos);
        }

        request.subscribe({
            next: () => {
                this.isLoading = false;
                this.notificationService.showSuccess('Éxito', 'Registro guardado correctamente');
                this.router.navigate(['/dashboard']);
            },
            error: (err) => {
                this.isLoading = false;
                console.error('Error al registrar:', err);
                if (err.status === 409 && err.error?.data) {
                    this.conflictData = err.error.data;
                    if (this.modalConflict) this.modalConflict.open();
                } else {
                    this.notificationService.showError('Error', 'No se pudo guardar el registro');
                }
            }
        });
    }

    onCancel() {
        this.router.navigate(['/dashboard']);
    }

    get formGroup() {
        return this.stepperForm?.masterFormGroup;
    }

    /** Helper: retorna el FormControl sin null para evitar errores de tipo en el template */
    getControl(name: string): FormControl | undefined {
        return this.stepperForm?.getFormControl(name) ?? undefined;
    }

    isLoading = false;
}