import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { PromotionService, Promotion } from '../core/services/promotion.service';

@Component({
  selector: 'app-promotions',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './promotions.component.html',
  styleUrl: './promotions.component.css',
})
export class PromotionsComponent implements OnInit {
  private svc    = inject(PromotionService);
  private router = inject(Router);

  promotions = signal<Promotion[]>([]);
  loading    = signal(true);

  ngOnInit() {
    this.svc.getAll().subscribe({
      next:  p => { this.promotions.set(p.filter(x => this.isActive(x))); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  isActive(p: Promotion): boolean {
    const now = new Date();
    return new Date(p.date_debut) <= now && now <= new Date(p.date_fin);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  copyCode(code: string, id: number) {
    navigator.clipboard.writeText(code).catch(() => {});
    this.copiedId.set(id);
    setTimeout(() => this.copiedId.set(null), 2000);
  }
  copiedId = signal<number | null>(null);

  usePromo(p: Promotion) {
    if (p.code_promo) {
      localStorage.setItem('active_promo', JSON.stringify({
        code: p.code_promo,
        remise_pct: p.remise_pct,
        titre: p.titre,
      }));
      navigator.clipboard.writeText(p.code_promo).catch(() => {});
    }
    this.router.navigate(['/shop']);
  }
}
