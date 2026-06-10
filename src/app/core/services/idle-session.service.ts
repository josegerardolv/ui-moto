import { Injectable, NgZone } from '@angular/core';
import { merge, fromEvent, Subscription, timer } from 'rxjs';
import { switchMap, throttleTime } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { NotificationService } from '../../shared/services/notification.service';

@Injectable({ providedIn: 'root' })
export class IdleSessionService {
  private readonly IDLE_TIME = 30 * 60 * 1000; // 30 minutos
  private sub: Subscription | null = null;
  private authSub: Subscription | null = null;

  constructor(
    private auth: AuthService,
    private notify: NotificationService,
    private router: Router,
    private zone: NgZone
  ) {}

  startWatching(): void {
    this.authSub = this.auth.isAuthenticated$.subscribe(isAuth => {
      isAuth ? this.start() : this.stop();
    });
  }

  private start(): void {
    if (this.sub) return;

    this.zone.runOutsideAngular(() => {
      const events$ = merge(
        fromEvent(document, 'mousemove'),
        fromEvent(document, 'keydown'),
        fromEvent(document, 'click'),
        fromEvent(document, 'scroll')
      );

      this.sub = events$.pipe(
        throttleTime(1000), // Limitar a un evento por seg
        switchMap(() => timer(this.IDLE_TIME))
      ).subscribe(() => {
        this.zone.run(() => this.logout());
      });
    });

    document.dispatchEvent(new MouseEvent('mousemove'));
  }

  private stop(): void {
    this.sub?.unsubscribe();
    this.sub = null;
  }

  private async logout(): Promise<void> {
    this.stop();
    this.notify.warning('Inactividad', 'Sesión cerrada automáticamente por falta de uso.');
    
    try {
      await this.auth.logout(); // logout ahora es async Promise<void> y ya navega
    } catch {
      this.auth.clearSession();
      this.router.navigate(['/login']); // fallback si logout falla
    }
  }
}
