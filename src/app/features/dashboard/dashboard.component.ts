import { Component, OnInit, ViewChild, TemplateRef, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UniversalIconComponent } from '@/app/shared/components/universal-icon/universal-icon.component';
import { InstitutionalCardComponent } from '@/app/shared/components/institutional-card/institutional-card.component';
import { BreadcrumbItem } from '@/app/shared/components/breadcrumb/breadcrumb.component';
import { InstitutionalTableComponent, TableColumn, TableConfig } from '@/app/shared/components/institutional-table/institutional-table.component';
import { TablePaginationComponent, PaginationConfig, PageChangeEvent } from '@/app/shared/components/table-pagination/table-pagination.component';
import { InstitutionalButtonComponent } from '@/app/shared/components/buttons/institutional-button.component';
import { TooltipDirective } from '@/app/shared/components/tooltip/tooltip.directive';
import { ConfirmationModalComponent } from '@/app/shared/components/modals/confirmation-modal.component';
import { ConfirmationConfig } from '@/app/shared/components/modals/confirmation-modal.component';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RegistroService } from '@/app/core/services/registro.service';
import { NotificationService } from '@/app/core/services/notification.service';
import { PermissionService } from '@/app/core/services/permission.service';
import { resumenDireccion } from '@/app/core/temp-registros-mock/registro-completo.model';
import type { RegistroCompleto } from '@/app/core/temp-registros-mock/registro-completo.model';
import { TableFiltersComponent } from '@/app/shared/components/table-filters/table-filters.component';

/** Fila de tabla derivada de RegistroCompleto (el registro completo viaja en `registro`). */
export interface DashboardTableRow {
    id: string;
    propietario: string;
    num_choferes: string;
    direccion: string;
    organizacion: string;
    registro: RegistroCompleto;
}

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        InstitutionalCardComponent,
        InstitutionalTableComponent,
        TablePaginationComponent,
        TableFiltersComponent,
        InstitutionalButtonComponent,
        TooltipDirective,
        ConfirmationModalComponent,
        ReactiveFormsModule,
        UniversalIconComponent
    ],
    templateUrl: './dashboard.component.html'
})

export class DashboardComponent implements OnInit {

    @ViewChild('actionsTemplate', { static: true }) actionsTemplate!: TemplateRef<any>;
    @ViewChild('choferesTemplate', { static: true }) choferesTemplate!: TemplateRef<any>;

    private readonly router = inject(Router);
    private readonly fb = inject(FormBuilder);
    private readonly destroyRef = inject(DestroyRef);
    private readonly registroService = inject(RegistroService);
    private readonly notificationService = inject(NotificationService);
    readonly perm = inject(PermissionService);

    breadcrumbItems: BreadcrumbItem[] = [
        { label: 'Dashboard' }
    ];

    tableConfig: TableConfig = {
        striped: true,
        hoverable: true,
        loading: false,
        localSort: true
    };

    columns: TableColumn[] = [];
    ModalForm!: FormGroup;
    showModal = false;
    modalMode: 'create' | 'edit' = 'create';
    editingId: number | null = null;
    itemToDelete: DashboardTableRow | null = null;
    showDeleteModal = false;
    deleteModalConfig: ConfirmationConfig = {
        title: 'Confirmar eliminación',
        message: '¿Está seguro de eliminar este registro?'
    };
    data: DashboardTableRow[] = [];
    originalData: DashboardTableRow[] = [];

    paginationConfig: PaginationConfig = {
        pageSize: 10,
        totalItems: 0,
        currentPage: 1,
        pageSizeOptions: [5, 10, 20, 50],
        showInfo: true
    };
    
    currentSearchTerm: string = '';

    ngOnInit() {
        this.initColumns();
        this.initForm();
        this.loadRegistros();
    }

    loadRegistros() {
        this.tableConfig = { ...this.tableConfig, loading: true };
        const { currentPage, pageSize } = this.paginationConfig;
        
        // Si hay un término de búsqueda, usamos el buscador del servicio
        const request = this.currentSearchTerm 
            ? this.registroService.search(this.currentSearchTerm, currentPage, pageSize)
            : this.registroService.getAll(currentPage, pageSize);

        request.pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (res: any) => {
                    const regs = res.data || [];
                    this.data = regs.map((r: any) => this.mapToRow(r));
                    this.originalData = [...this.data];
                    
                    // Sincronizar el total del backend con el componente de paginación
                    this.paginationConfig = {
                        ...this.paginationConfig,
                        totalItems: res.meta?.total ?? res.total ?? 0,
                    };
                    this.tableConfig = { ...this.tableConfig, loading: false };
                },
                error: (err) => {
                    this.tableConfig = { ...this.tableConfig, loading: false };
                    this.paginationConfig.totalItems = 0;
                    // console.error('Error al cargar registros:', err);
                }
            });
    }

    private mapToRow(r: any): DashboardTableRow {
        return {
            id: r.id,
            propietario: (r.nombrePropietario || 'Sin nombre').toUpperCase(),
            num_choferes: String(r.numeroChoferes ?? 0),
            direccion: r.direccion || 'Sin dirección',
            organizacion: r.organizacion || '—',
            registro: r,
        };
    }

    private formatNombre(persona: any): string {
        if (!persona) return 'Sin nombre';
        
        const partes = [persona.nombre, persona.apellido_paterno, persona.apellido_materno];
        
        return partes
            .filter(p => p != null && String(p).trim().toLowerCase() !== 'null' && String(p).trim() !== '')
            .map(p => {
                const cleanedStr = String(p).replace(/\bnull\b/gi, '').trim();
                return cleanedStr.split(/\s+/).filter(Boolean).map(word => 
                    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
                ).join(' ');
            })
            .filter(p => p !== '')
            .join(' ') || 'Sin nombre';
    }

    private cleanNullText(text: any, fallback: string): string {
        if (text == null) return fallback;
        const cleaned = String(text).replace(/\bnull\b/gi, '').replace(/\s+/g, ' ').trim();
        
        if (cleaned === '') return fallback;
        return cleaned.split(/\s+/).map(word => 
            word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        ).join(' ');
    }

    initForm() {
        this.ModalForm = this.fb.group({
            propietario: ['', Validators.required],
            num_choferes: ['', Validators.required],
            direccion: ['', Validators.required],
            organizacion: ['', Validators.required]
        });
    }

    initColumns() {
        this.columns = [
            { key: 'propietario', label: 'Nombre del Propietario', align: 'left' },
            { key: 'direccion', label: 'Dirección', align: 'left' },
            { key: 'organizacion', label: 'Organización', align: 'left' },
            { 
                key: 'num_choferes', 
                label: 'Numero de Choferes', 
                align: 'center',
                template: this.choferesTemplate 
            },
            {
                key: 'acciones',
                label: 'Acciones',
                align: 'center',
                template: this.actionsTemplate
            }
        ];
    }

    openEdit(item: DashboardTableRow) {
        this.router.navigate(['/nuevo-registro'], {
            state: {
                mode: 'edit',
                data: item.registro
            }
        });
    }

    onModalSubmit() {
        if (this.ModalForm.invalid) {
            this.ModalForm.markAllAsTouched();
            return;
        }

        const formValue = this.ModalForm.value;

        this.data = this.data.map(item =>
            item.id === String(this.editingId) ? { ...item, ...formValue } : item
        );
        this.originalData = [...this.data];

        this.closeModal();
    }

    confirmDelete() {
        if (!this.itemToDelete) return;
        const idToDelete = this.itemToDelete.id;
        
        this.registroService.deleteRegistro(idToDelete)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.notificationService.showSuccess('Eliminado', 'El registro se ha eliminado correctamente.');
                    this.loadRegistros(); // Recargar la tabla
                    this.closeDeleteModal();
                },
                error: (err) => {
                    this.notificationService.showError('Error', 'No se pudo eliminar el registro.');
                    this.closeDeleteModal();
                }
            });
    }

    closeDeleteModal() {
        this.showDeleteModal = false;
        this.itemToDelete = null;
    }

    closeModal() {
        this.showModal = false;
        this.editingId = null;
        this.ModalForm.reset();
    }

    filterData(searchTerm: string) {
        this.currentSearchTerm = searchTerm;
        this.paginationConfig.currentPage = 1; // Volver a la página 1 al buscar
        this.loadRegistros();
    }

    onPageChange(event: PageChangeEvent) {
        this.paginationConfig.currentPage = event.page;
        this.paginationConfig.pageSize = event.pageSize;
        this.loadRegistros();
    }

    agregarRegistro() {
        this.router.navigate(['/nuevo-registro']);
    }

    view(item: DashboardTableRow) {
        this.tableConfig = { ...this.tableConfig, loading: true };
        this.registroService.getById(item.id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (fullRegistro) => {
                    this.tableConfig = { ...this.tableConfig, loading: false };
                    this.router.navigate(['/informacion'], {
                        state: {
                            data: fullRegistro
                        }
                    });
                },
                error: (err) => {
                    this.tableConfig = { ...this.tableConfig, loading: false };
                    // console.error('Error al obtener detalle:', err);
                    alert('No se pudo cargar el detalle del registro.');
                }
            });
    }

    onDelete(item: DashboardTableRow) {
        this.itemToDelete = item;

        this.deleteModalConfig = {
            title: 'Eliminar Registro',
            message: `¿Estás seguro de eliminar el registro de "${item.propietario}"? Esta acción no se puede deshacer.`,
            type: 'danger',
            confirmText: 'Eliminar',
            cancelText: 'Cancelar'
        };

        this.showDeleteModal = true;
    }

}
