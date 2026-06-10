import {
  Component,
  Input,
  Optional,
  forwardRef,
  OnInit,
  ChangeDetectorRef,
  HostListener,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ReactiveFormsModule,
  ControlContainer,
  FormControl,
  AbstractControl,
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';

export interface ColorOption {
  name: string;
  hex: string;
}

export const VEHICLE_COLORS: ColorOption[] = [
  // ── Blancos y cremas ──
  { name: 'Blanco', hex: '#FFFFFF' },
  { name: 'Blanco Perla', hex: '#F8F4EC' },
  { name: 'Blanco Marfil', hex: '#FFFFF0' },
  { name: 'Blanco Hueso', hex: '#F5F5DC' },
  { name: 'Blanco Nieve', hex: '#FFFAFA' },
  { name: 'Crema', hex: '#FFFDD0' },
  { name: 'Beige', hex: '#F5F0E1' },
  { name: 'Beige Oscuro', hex: '#D2B48C' },
  { name: 'Arena', hex: '#C2B280' },
  { name: 'Champán', hex: '#FAD6A5' },
  // ── Negros y antracitas ──
  { name: 'Negro', hex: '#1A1A1A' },
  { name: 'Negro Azabache', hex: '#08080A' },
  { name: 'Negro Mate', hex: '#2B2B2B' },
  { name: 'Carbón', hex: '#36454F' },
  { name: 'Antracita', hex: '#293133' },
  { name: 'Grafito', hex: '#3B3B3B' },
  { name: 'Pizarra', hex: '#2F4F4F' },
  // ── Grises y plateados ──
  { name: 'Gris Claro', hex: '#D3D3D3' },
  { name: 'Gris', hex: '#9E9E9E' },
  { name: 'Gris Medio', hex: '#808080' },
  { name: 'Gris Oscuro', hex: '#4A4A4A' },
  { name: 'Gris Plata', hex: '#C0C0C0' },
  { name: 'Gris Perla', hex: '#B0BEC5' },
  { name: 'Gris Titanio', hex: '#787878' },
  { name: 'Gris Cemento', hex: '#95A5A6' },
  { name: 'Gris Nube', hex: '#BFC9CA' },
  { name: 'Gris Acero', hex: '#607D8B' },
  { name: 'Gris Humo', hex: '#708090' },
  { name: 'Gris Marengo', hex: '#4C5866' },
  { name: 'Gris Raton', hex: '#6D7B8D' },
  { name: 'Gris Pistola', hex: '#4F5B66' },
  { name: 'Plateado', hex: '#A8A9AD' },
  { name: 'Plateado Brillante', hex: '#E8E8E8' },
  // ── Blancos metálicos ──
  { name: 'Blanco Glaciar', hex: '#EBF0F1' },
  { name: 'Blanco Nórdico', hex: '#F0F0F0' },
  { name: 'Blanco Ártico', hex: '#E8F4F8' },
  // ── Rojos ──
  { name: 'Rojo', hex: '#D32F2F' },
  { name: 'Rojo Claro', hex: '#EF5350' },
  { name: 'Rojo Oscuro', hex: '#8B0000' },
  { name: 'Rojo Fuego', hex: '#CC0000' },
  { name: 'Rojo Carmesí', hex: '#DC143C' },
  { name: 'Rojo Cereza', hex: '#990000' },
  { name: 'Rojo Rubí', hex: '#9B111E' },
  { name: 'Rojo Bordeaux', hex: '#7B1C2A' },
  { name: 'Rojo Granate', hex: '#800000' },
  { name: 'Rojo Vino', hex: '#722F37' },
  { name: 'Rojo Ferrari', hex: '#FF2800' },
  { name: 'Rojo Tomate', hex: '#CE2939' },
  { name: 'Rojo Escarlata', hex: '#FF2400' },
  { name: 'Rojo Coral', hex: '#FF4444' },
  { name: 'Rojo Metálico', hex: '#A52A2A' },
  // ── Rosas y fucsia ──
  { name: 'Rosa', hex: '#E91E63' },
  { name: 'Rosa Claro', hex: '#F8BBD9' },
  { name: 'Rosa Pastel', hex: '#FFB6C1' },
  { name: 'Rosa Fucsia', hex: '#FF1493' },
  { name: 'Rosa Salmon', hex: '#FA8072' },
  { name: 'Rosa Mexicano', hex: '#E4007C' },
  { name: 'Magenta', hex: '#FF00FF' },
  // ── Naranjas ──
  { name: 'Naranja', hex: '#E65100' },
  { name: 'Naranja Claro', hex: '#FF8C00' },
  { name: 'Naranja Brillante', hex: '#FF6600' },
  { name: 'Naranja Coral', hex: '#FF7043' },
  { name: 'Naranja Salmón', hex: '#FF5733' },
  { name: 'Naranja Cobre', hex: '#CB6D51' },
  { name: 'Naranja Quemado', hex: '#CC5500' },
  { name: 'Terracota', hex: '#E07050' },
  { name: 'Melocotón', hex: '#FFCBA4' },
  // ── Amarillos ──
  { name: 'Amarillo', hex: '#F9A825' },
  { name: 'Amarillo Claro', hex: '#FFFF99' },
  { name: 'Amarillo Brillante', hex: '#FFD700' },
  { name: 'Amarillo Limón', hex: '#FFF44F' },
  { name: 'Amarillo Mostaza', hex: '#FFDB58' },
  { name: 'Amarillo Dorado', hex: '#D4A017' },
  { name: 'Amarillo Canario', hex: '#FFEF00' },
  { name: 'Amarillo Escolar', hex: '#FFD700' },
  { name: 'Amarillo Champagne', hex: '#F7E7CE' },
  { name: 'Amarillo Sol', hex: '#FFC200' },
  { name: 'Amarillo Taxi', hex: '#F7B731' },
  // ── Dorados y bronces ──
  { name: 'Dorado', hex: '#FFD700' },
  { name: 'Dorado Oscuro', hex: '#B8860B' },
  { name: 'Dorado Metálico', hex: '#D4AF37' },
  { name: 'Dorado Champagne', hex: '#C5A028' },
  { name: 'Bronce', hex: '#CD7F32' },
  { name: 'Cobre', hex: '#B87333' },
  { name: 'Cobre Oscuro', hex: '#954535' },
  // ── Verdes ──
  { name: 'Verde', hex: '#2E7D32' },
  { name: 'Verde Claro', hex: '#66BB6A' },
  { name: 'Verde Menta', hex: '#98FF98' },
  { name: 'Verde Lima', hex: '#7CB342' },
  { name: 'Verde Prado', hex: '#4CAF50' },
  { name: 'Verde Bosque', hex: '#228B22' },
  { name: 'Verde Olivo', hex: '#6B6B3A' },
  { name: 'Verde Militar', hex: '#4B5320' },
  { name: 'Verde Caza', hex: '#355E3B' },
  { name: 'Verde Jade', hex: '#00A36C' },
  { name: 'Verde Esmeralda', hex: '#50C878' },
  { name: 'Verde Musgo', hex: '#8A9A5B' },
  { name: 'Verde Aguacate', hex: '#568203' },
  { name: 'Verde Pistache', hex: '#93C572' },
  { name: 'Verde Teal', hex: '#008080' },
  { name: 'Verde Petróleo', hex: '#1B4F4F' },
  { name: 'Verde Salvia', hex: '#8FBC8F' },
  { name: 'Verde Cactus', hex: '#3A6B35' },
  { name: 'Verde Botella', hex: '#006A4E' },
  { name: 'Verde Racing', hex: '#00531B' },
  { name: 'Verde Neón', hex: '#39FF14' },
  // ── Azules ──
  { name: 'Azul', hex: '#1565C0' },
  { name: 'Azul Claro', hex: '#64B5F6' },
  { name: 'Azul Cielo', hex: '#87CEEB' },
  { name: 'Azul Bebé', hex: '#A8D8EA' },
  { name: 'Azul Marino', hex: '#0D1B4B' },
  { name: 'Azul Noche', hex: '#0A1931' },
  { name: 'Azul Eléctrico', hex: '#0060FF' },
  { name: 'Azul Cobalto', hex: '#0047AB' },
  { name: 'Azul Zafiro', hex: '#0F52BA' },
  { name: 'Azul Real', hex: '#4169E1' },
  { name: 'Azul Acero', hex: '#4682B4' },
  { name: 'Azul Pizarra', hex: '#6A5ACD' },
  { name: 'Azul Índigo', hex: '#3F51B5' },
  { name: 'Azul Persa', hex: '#1C39BB' },
  { name: 'Azul Turquesa', hex: '#00B4D8' },
  { name: 'Azul Aqua', hex: '#00FFFF' },
  { name: 'Azul Metálico', hex: '#32527B' },
  { name: 'Azul Atlántico', hex: '#005B8E' },
  { name: 'Azul Hielo', hex: '#99C5C4' },
  { name: 'Azul Racing', hex: '#002366' },
  // ── Turquesas y aguamarinas ──
  { name: 'Turquesa', hex: '#00BCD4' },
  { name: 'Turquesa Oscuro', hex: '#00796B' },
  { name: 'Aguamarina', hex: '#7FFFD4' },
  { name: 'Cian', hex: '#00BCD4' },
  { name: 'Cian Oscuro', hex: '#008B8B' },
  // ── Morados y violetas ──
  { name: 'Morado', hex: '#6A1B9A' },
  { name: 'Morado Claro', hex: '#9C27B0' },
  { name: 'Morado Oscuro', hex: '#4A148C' },
  { name: 'Violeta', hex: '#7F00FF' },
  { name: 'Violeta Oscuro', hex: '#4B0082' },
  { name: 'Lavanda', hex: '#E6E6FA' },
  { name: 'Lila', hex: '#C8A2C8' },
  { name: 'Púrpura', hex: '#800080' },
  { name: 'Púrpura Oscuro', hex: '#660066' },
  { name: 'Uva', hex: '#6F2DA8' },
  { name: 'Berenjena', hex: '#614051' },
  // ── Cafés y marrones ──
  { name: 'Café', hex: '#795548' },
  { name: 'Café Claro', hex: '#A0785A' },
  { name: 'Café Oscuro', hex: '#4E342E' },
  { name: 'Café Chocolate', hex: '#3D0C02' },
  { name: 'Café Caramelo', hex: '#C68642' },
  { name: 'Café Canela', hex: '#D2691E' },
  { name: 'Café Avellana', hex: '#7B5E57' },
  { name: 'Marrón', hex: '#800000' },
  { name: 'Caoba', hex: '#C04000' },
  { name: 'Sepia', hex: '#704214' },
  { name: 'Tierra', hex: '#9C7653' },
  { name: 'Ocre', hex: '#CC7722' },
  { name: 'Ámbar', hex: '#FFBF00' },
  // ── Metálicos especiales ──
  { name: 'Plata Metálica', hex: '#A9A9A9' },
  { name: 'Aluminio', hex: '#848789' },
  { name: 'Titanio', hex: '#878681' },
  { name: 'Cromo', hex: '#DBE0E3' },
  { name: 'Gunmetal', hex: '#2a3439' },
  { name: 'Oro Rosa', hex: '#B76E79' },
  { name: 'Platino', hex: '#E5E4E2' },
  // ── Colores especiales / raros ──
  { name: 'Verde Militar Mate', hex: '#3C3F2A' },
  { name: 'Caqui', hex: '#C3B091' },
  { name: 'Marengo', hex: '#4C5866' },
  { name: 'Borgoña', hex: '#800020' },
  { name: 'Ciruela', hex: '#DDA0DD' },
  { name: 'Frambuesa', hex: '#E30B5C' },
  { name: 'Bermellón', hex: '#E34234' },
  { name: 'Coral', hex: '#FF7F50' },
  { name: 'Salmón', hex: '#FA8072' },
  { name: 'Rosado', hex: '#FF66CC' },
  { name: 'Tomate', hex: '#FF6347' },
  { name: 'Canela', hex: '#D2691E' },
  { name: 'Vainilla', hex: '#F3E5AB' },
  { name: 'Mandarina', hex: '#F28500' },
  { name: 'Melocotón Oscuro', hex: '#FFAF60' },
];

@Component({
  selector: 'app-color-picker',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ColorPickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="color-picker-wrapper relative" (clickOutside)="closeDropdown()">
      <!-- Trigger / campo visible -->
      <div
        class="color-trigger flex items-center gap-2 px-3 py-[14px] border rounded-md cursor-pointer transition-all duration-200 bg-white"
        [ngClass]="{
          'border-institucional-primario ring-2 ring-institucional-primario/20': isOpen,
          'border-red-500': isInvalid && !isOpen,
          'border-[#10B981]': isValidTouched && !isOpen,
          'border-gray-300 hover:border-institucional-primario': !isOpen && !isInvalid && !isValidTouched
        }"
        (click)="toggleDropdown()"
        [title]="selectedColor ? selectedColor.name : ''">

        <!-- Swatch del color seleccionado -->
        <span
          class="color-swatch flex-shrink-0 w-6 h-6 rounded-md border border-gray-200 shadow-sm transition-all duration-200"
          [style.background-color]="selectedColor ? selectedColor.hex : 'transparent'"
          [style.border-color]="selectedColor ? selectedColor.hex : '#D1D5DB'">
        </span>

        <!-- Texto -->
        <span class="flex-1 text-sm truncate" [ngClass]="selectedColor ? 'text-gray-800' : 'text-gray-400'">
          {{ selectedColor ? selectedColor.name : label }}
        </span>

        <!-- Requerido -->
        <span *ngIf="required && !selectedColor" class="text-red-500 text-xs font-bold">*</span>

        <!-- Flecha -->
        <svg class="w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-200"
             [class.rotate-180]="isOpen"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
        </svg>
      </div>

      <!-- Label flotante -->
      <label class="absolute text-xs font-semibold px-1 bg-white pointer-events-none transition-all"
             [ngClass]="selectedColor || isOpen ? '-top-2 left-3 text-institucional-primario' : 'hidden'">
        {{ label }} <span *ngIf="required" class="text-red-500">*</span>
      </label>

      <!-- Dropdown -->
      <div *ngIf="isOpen"
           class="color-dropdown absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden"
           style="max-height: 320px;">

        <!-- Buscador -->
        <div class="sticky top-0 bg-white border-b border-gray-100 p-2 z-10">
          <div class="relative">
            <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
                 fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              #searchInput
              type="text"
              class="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-institucional-primario"
              placeholder="Buscar color..."
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterColors()"
              (click)="$event.stopPropagation()">
          </div>
        </div>

        <!-- Lista de colores -->
        <div class="overflow-y-auto" style="max-height: 250px;">
          <div *ngIf="filteredColors.length === 0" class="py-6 text-center text-gray-400 text-sm">
            No se encontró el color "{{ searchTerm }}"
          </div>
          <div
            *ngFor="let color of filteredColors"
            class="color-option flex items-center gap-3 px-3 py-2 cursor-pointer transition-all duration-150 hover:bg-gray-50"
            [ngClass]="{'bg-institucional-primario/8': selectedColor?.name === color.name}"
            (click)="selectColor(color)">

            <!-- Swatch grande -->
            <span class="w-7 h-7 rounded-lg flex-shrink-0 border shadow-sm"
                  [style.background-color]="color.hex"
                  [style.border-color]="color.hex === '#FFFFFF' || color.hex === '#FFFDD0' || color.hex === '#F5F0E1' ? '#D1D5DB' : color.hex">
            </span>

            <!-- Nombre -->
            <span class="text-sm text-gray-700 flex-1" [innerHTML]="highlight(color.name)"></span>

            <!-- Check si está seleccionado -->
            <svg *ngIf="selectedColor?.name === color.name"
                 class="w-4 h-4 text-institucional-primario flex-shrink-0"
                 fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
            </svg>
          </div>
        </div>
      </div>
    </div>

    <!-- Mensajes de error -->
    <div *ngIf="isInvalid" class="flex items-center mt-1 text-red-500 text-xs font-medium">
      <svg class="w-3 h-3 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
      </svg>
      Este campo es requerido
    </div>
  `,
  styles: [`
    .color-picker-wrapper {
      position: relative;
      font-family: 'Montserrat', sans-serif;
    }

    .color-trigger {
      min-height: 52px;
    }

    .color-dropdown {
      animation: dropdownFadeIn 0.15s ease-out;
    }

    @keyframes dropdownFadeIn {
      from { opacity: 0; transform: translateY(-6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .color-option:active {
      background-color: rgba(139, 21, 56, 0.06);
    }
  `]
})
export class ColorPickerComponent implements OnInit, ControlValueAccessor {
  @Input() controlName = '';
  @Input() label = 'Color';
  @Input() required = false;
  @Input() control?: AbstractControl | FormControl | null;

  colors: ColorOption[] = VEHICLE_COLORS;
  filteredColors: ColorOption[] = [...VEHICLE_COLORS];
  selectedColor: ColorOption | null = null;
  isOpen = false;
  searchTerm = '';

  private _onChange: (value: any) => void = () => {};
  private _onTouched: () => void = () => {};
  private _disabled = false;

  constructor(
    @Optional() private controlContainer: ControlContainer,
    private cdr: ChangeDetectorRef,
    private elRef: ElementRef
  ) {}

  ngOnInit(): void {
    if (!this.control && this.controlName && this.controlContainer?.control) {
      this.control = this.controlContainer.control.get(this.controlName) as FormControl;
    }
  }

  get isInvalid(): boolean {
    if (!this.control) return false;
    return this.control.invalid && this.control.touched;
  }

  get isValidTouched(): boolean {
    if (!this.control) return false;
    return this.control.valid && this.control.touched;
  }

  toggleDropdown(): void {
    if (this._disabled) return;
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.searchTerm = '';
      this.filteredColors = [...this.colors];
      // Focus en el input de búsqueda
      setTimeout(() => {
        const searchEl = this.elRef.nativeElement.querySelector('input[type="text"]');
        if (searchEl) searchEl.focus();
      }, 50);
    } else {
      if (this.control) this.control.markAsTouched();
      this._onTouched();
    }
  }

  closeDropdown(): void {
    if (this.isOpen) {
      this.isOpen = false;
      if (this.control) this.control.markAsTouched();
      this._onTouched();
      this.cdr.markForCheck();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.closeDropdown();
    }
  }

  selectColor(color: ColorOption): void {
    this.selectedColor = color;
    this.isOpen = false;
    this._onChange(color.name);
    if (this.control) {
      this.control.setValue(color.name);
      this.control.markAsTouched();
      this.control.markAsDirty();
    }
    this._onTouched();
    this.cdr.markForCheck();
  }

  filterColors(): void {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) {
      this.filteredColors = [...this.colors];
    } else {
      this.filteredColors = this.colors.filter(c =>
        c.name.toLowerCase().includes(term)
      );
    }
  }

  highlight(name: string): string {
    if (!this.searchTerm.trim()) return name;
    const regex = new RegExp(`(${this.searchTerm.trim()})`, 'gi');
    return name.replace(regex, '<mark class="bg-yellow-100 text-gray-900 rounded px-0.5">$1</mark>');
  }

  // ControlValueAccessor
  writeValue(value: any): void {
    if (value) {
      this.selectedColor = this.colors.find(c => c.name === value) || null;
    } else {
      this.selectedColor = null;
    }
    this.cdr.markForCheck();
  }

  registerOnChange(fn: any): void { this._onChange = fn; }
  registerOnTouched(fn: any): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void {
    this._disabled = isDisabled;
    this.cdr.markForCheck();
  }
}
