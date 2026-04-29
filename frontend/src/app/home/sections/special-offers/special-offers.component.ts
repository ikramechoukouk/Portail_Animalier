import { Component, OnInit, OnDestroy, NgZone, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { PromotionService, Promotion } from '../../../core/services/promotion.service';

@Component({
  selector: 'app-special-offers',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './special-offers.component.html',
  styleUrls: ['./special-offers.component.css'],
})
export class SpecialOffersComponent implements OnInit, OnDestroy {
  currentIndex = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  activePromos = signal<Promotion[]>([]);
  loading      = signal(true);

  constructor(private ngZone: NgZone, private router: Router, private promoSvc: PromotionService) {}

  ngOnInit() {
    this.promoSvc.getAll().subscribe({
      next: (promos: Promotion[]) => {
        const now = new Date();
        this.activePromos.set(promos.filter((p: Promotion) =>
          new Date(p.date_debut) <= now && now <= new Date(p.date_fin)
        ));
        this.loading.set(false);
        this.startAutoSlide();
      },
      error: () => this.loading.set(false),
    });
  }

  ngOnDestroy() {
    if (this.intervalId !== null) clearInterval(this.intervalId);
  }

  private startAutoSlide() {
    if (this.activePromos().length <= 1) return;
    this.ngZone.runOutsideAngular(() => {
      this.intervalId = setInterval(() => {
        this.ngZone.run(() => this.nextSlide());
      }, 3500);
    });
  }

  prevSlide() {
    const len = this.activePromos().length;
    if (len === 0) return;
    this.currentIndex = (this.currentIndex - 1 + len) % len;
  }

  nextSlide() {
    const len = this.activePromos().length;
    if (len === 0) return;
    this.currentIndex = (this.currentIndex + 1) % len;
  }

  get transformValue() {
    const cols = Math.min(this.activePromos().length, 3);
    const pct  = cols > 0 ? 100 / cols : 100;
    return `translateX(-${this.currentIndex * pct}%)`;
  }

  usePromo(p: Promotion) {
    if (p.code_promo) {
      localStorage.setItem('active_promo', JSON.stringify({
        code: p.code_promo,
        remise_pct: p.remise_pct,
        titre: p.titre,
      }));
    }
    this.router.navigate(['/shop']);
  }

  imageUrl(p: Promotion): string {
    if (!p.image) return '';
    return p.image.startsWith('http') ? p.image : `http://127.0.0.1:8000${p.image}`;
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }
}
