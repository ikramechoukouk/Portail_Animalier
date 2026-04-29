import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoyaltyService, LoyaltyData } from '../../core/services/loyalty.service';

@Component({
  selector: 'app-loyalty',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './loyalty.component.html',
  styleUrl: './loyalty.component.css',
})
export class LoyaltyComponent implements OnInit {
  private svc = inject(LoyaltyService);

  data    = signal<LoyaltyData | null>(null);
  loading = signal(true);
  error   = signal('');

  ngOnInit() {
    this.svc.getMyLoyalty().subscribe({
      next:  d  => { this.data.set(d); this.loading.set(false); },
      error: () => { this.error.set('Impossible de charger vos points.'); this.loading.set(false); }
    });
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  tierColor(tier: string): string {
    const map: Record<string, string> = {
      BRONZE: '#CD7F32', SILVER: '#9CA3AF', GOLD: '#FBBF24', PLATINE: '#818CF8'
    };
    return map[tier] ?? '#9CA3AF';
  }
}
