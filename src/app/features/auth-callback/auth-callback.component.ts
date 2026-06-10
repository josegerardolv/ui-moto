import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div class="bg-white rounded-2xl shadow-xl border border-gray-200 p-10 max-w-sm w-full text-center space-y-6">

        <div class="mx-auto h-16 w-16 bg-guinda-600 rounded-2xl flex items-center justify-center shadow-lg">
          <img src="assets/images/icons/Icon_vino.svg" alt="SEMOVI Logo" class="h-10 w-10">
        </div>

        <!-- Estado: procesando -->
        <ng-container *ngIf="isProcessing && !hasError">
          <svg class="animate-spin mx-auto h-10 w-10 text-guinda-600"
               xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
            </path>
          </svg>
          <p class="text-gray-600 text-sm">Verificando sesión…</p>
        </ng-container>

        <!-- Estado: error -->
        <ng-container *ngIf="hasError">
          <div class="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-left">
            <div class="flex items-start space-x-2">
              <svg class="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clip-rule="evenodd"></path>
              </svg>
              <p class="text-sm text-red-700">{{ errorMessage }}</p>
            </div>
          </div>
          <button type="button" (click)="retry()"
            class="w-full py-3 px-4 bg-institucional-guinda text-white font-semibold rounded-xl
                   hover:bg-institucional-guinda-dark transition-all duration-200 shadow-lg">
            Reintentar inicio de sesión
          </button>
        </ng-container>

        <p class="text-xs text-gray-500 pt-2 border-t border-gray-100">
          Registro de Mototaxi · SEMOVI Oaxaca
        </p>
      </div>
    </div>
  `
})
export class AuthCallbackComponent implements OnInit {
  isProcessing = true;
  hasError = false;
  errorMessage = 'Ocurrió un error durante la autenticación.';

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const params           = this.route.snapshot.queryParamMap;
    const code             = params.get('code');
    const state            = params.get('state');
    const oauthError       = params.get('error');
    const errorDescription = params.get('error_description');

    if (oauthError) { this.showError(errorDescription ?? oauthError); return; }
    if (!code)  { this.showError('No se recibió el código de autorización del servidor.'); return; }
    if (!state) { this.showError('No se recibió el parámetro de estado.'); return; }

    this.authService.handleCallback(code, state).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Error al procesar la respuesta del servidor.';
      this.showError(message);
    });
  }

  retry(): void {
    this.authService.startLogin().catch(() => this.router.navigate(['/login']));
  }

  private showError(message: string): void {
    this.isProcessing = false;
    this.hasError = true;
    this.errorMessage = message;
  }
}
