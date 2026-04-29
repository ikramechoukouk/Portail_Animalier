import { Component, inject, OnInit, OnDestroy, NgZone, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommandeService } from '../core/services/commande.service';

@Component({
  selector: 'app-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './success.component.html',
  styleUrl: './success.component.css'
})
export class SuccessComponent implements OnInit, OnDestroy {

  private route = inject(ActivatedRoute);
  private svc   = inject(CommandeService);
  private zone  = inject(NgZone);
  private cdr   = inject(ChangeDetectorRef);

  loading = true;
  paid    = false;
  error   = '';
  email: string | null = null;

  private timer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;   // ← guard contre double-mount

  ngOnInit() {
    const sessionId = this.route.snapshot.queryParamMap.get('session_id');

    console.log('🔥 SESSION ID =', sessionId);

    if (!sessionId) {
      this.loading = false;
      this.error   = "Session introuvable dans l'URL.";
      this.cdr.detectChanges();
      return;
    }

    this.poll(sessionId, 0);
  }

  ngOnDestroy() {
    this.destroyed = true;
    if (this.timer) clearTimeout(this.timer);
  }

  private poll(sessionId: string, attempt: number) {
    if (this.destroyed) return;

    if (attempt >= 8) {
      this.zone.run(() => {
        this.loading = false;
        this.error   = 'Paiement non confirmé après plusieurs tentatives.';
        this.cdr.detectChanges();
      });
      return;
    }

    this.svc.getSessionStatus(sessionId).subscribe({
      next: (res) => {
        if (this.destroyed) return;

        console.log('Stripe response:', res);

        // ✅ SUCCÈS
        if (res.payment_status === 'paid' || res.status === 'complete') {
          this.zone.run(() => {
            this.loading = false;
            this.paid    = true;
            this.email   = res.customer_email;
            this.cdr.detectChanges();   // ← force le re-render
          });
          return;
        }

        // ❌ ÉCHEC CLAIR
        if (res.payment_status === 'unpaid' || res.status === 'expired') {
          this.zone.run(() => {
            this.loading = false;
            this.error   = 'Paiement non confirmé.';
            this.cdr.detectChanges();
          });
          return;
        }

        // 🔄 RETRY
        this.timer = setTimeout(
          () => this.poll(sessionId, attempt + 1),
          2000
        );
      },

      error: (err) => {
        if (this.destroyed) return;

        const httpStatus: number = err?.status ?? 0;

        if (httpStatus >= 400 && httpStatus < 500) {
          this.zone.run(() => {
            this.loading = false;
            this.error   = err?.error?.detail || `Erreur ${httpStatus}`;
            this.cdr.detectChanges();
          });
          return;
        }

        this.timer = setTimeout(
          () => this.poll(sessionId, attempt + 1),
          2000
        );
      }
    });
  }
}