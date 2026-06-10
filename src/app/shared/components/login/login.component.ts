import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '@environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-100 flex items-center justify-center py-6 px-4 sm:px-6 lg:px-8">
      <div class="max-w-md w-full space-y-8">
        <div class="bg-white rounded-2xl shadow-xl border border-gray-200 p-8 sm:p-10">

          <!-- Branding -->
          <div class="text-center">
            <div class="mx-auto h-20 w-20 bg-guinda-600 rounded-2xl flex items-center justify-center shadow-lg mb-6">
              <img src="assets/images/icons/Icon_vino.svg" alt="SEMOVI Logo" class="h-12 w-12">
            </div>
            <h1 class="text-2xl font-bold text-gray-900">Registro de Mototaxi</h1>
            <p class="mt-2 text-gray-600 text-sm">Registro de Transporte Oaxaca - SEMOVI</p>
          </div>

          <!-- Estado: redirigiendo -->
          <div *ngIf="isRedirecting && !hasError" class="space-y-6 text-center">
            <svg class="animate-spin mx-auto h-10 w-10 text-guinda-600"
                 xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
              </path>
            </svg>
            <p class="text-gray-600 text-sm">Redirigiendo al servidor de autenticacion...</p>
          </div>

          <!-- Estado: error -->
          <div *ngIf="hasError" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4">
            <p class="text-sm">{{ errorMessage }}</p>
          </div>

          <!-- Boton de inicio de sesion -->
          <div class="mt-4">
            <button type="button" (click)="initiateLogin()"
              [disabled]="isRedirecting && !hasError"
              class="w-full flex justify-center py-4 px-4 rounded-xl text-white font-semibold
                     bg-institucional-guinda hover:bg-institucional-guinda-dark
                     disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all duration-200">
              <svg class="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1">
                </path>
              </svg>
              Iniciar sesion con SEMOVI
            </button>
          </div>

          <!-- Footer -->
          <div class="text-center mt-8 pt-6 border-t border-gray-200">
            <p class="text-xs text-gray-500">
              &copy; {{ currentYear }} SEMOVI Oaxaca - Registro de Mototaxi - <span class="font-semibold">Version {{ appVersion }}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent implements OnInit, OnDestroy {
  isRedirecting = true;
  hasError = false;
  errorMessage = 'No se pudo conectar con el servidor de autenticacion. Intenta de nuevo.';
  currentYear = new Date().getFullYear();
  appVersion = environment.app.version;

  private redirectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
      return;
    }
    // Auto-redirigir al auth server tras 2 segundos
    this.redirectTimer = setTimeout(() => this.initiateLogin(), 2000);
  }

  ngOnDestroy(): void {
    if (this.redirectTimer !== null) clearTimeout(this.redirectTimer);
  }

  initiateLogin(): void {
    this.isRedirecting = true;
    this.hasError = false;
    this.authService.startLogin().catch(() => {
      this.isRedirecting = false;
      this.hasError = true;
    });
  }
}
