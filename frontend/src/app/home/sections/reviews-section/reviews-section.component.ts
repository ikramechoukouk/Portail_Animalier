import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { AvisService, Avis, AvisStats } from '../../../core/services/avis.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-reviews-section',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './reviews-section.component.html',
  styleUrl: './reviews-section.component.css'
})
export class ReviewsSectionComponent implements OnInit {
  private svc    = inject(AvisService);
  private auth   = inject(AuthService);
  private router = inject(Router);

  isLoggedIn = this.auth.isLoggedIn;

  avis    = signal<Avis[]>([]);
  stats   = signal<AvisStats | null>(null);
  loading = signal(true);
  current = signal(0);

  displayed = computed<Avis[]>(() => {
    const all = this.avis();
    if (all.length === 0) return [];
    const c = this.current();
    return [all[c], all[(c + 1) % all.length], all[(c + 2) % all.length]].filter(Boolean);
  });

  ngOnInit() {
    this.svc.getAll().subscribe({
      next: (data) => { this.avis.set(data); this.loading.set(false); },
      error: ()     => this.loading.set(false)
    });
    this.svc.getStats().subscribe({
      next: (s) => this.stats.set(s),
      error: ()  => {}
    });
  }

  prev() {
    const len = this.avis().length;
    if (len === 0) return;
    this.current.set((this.current() - 1 + len) % len);
  }

  next() {
    const len = this.avis().length;
    if (len === 0) return;
    this.current.set((this.current() + 1) % len);
  }

  goToFeedback() {
    if (this.isLoggedIn()) {
      this.router.navigate(['/feedback']);
    } else {
      this.router.navigate(['/login'], { queryParams: { next: '/feedback' } });
    }
  }

  stars(note: number): number[] {
    return Array.from({ length: 5 }, (_, i) => i + 1);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  get filledStars(): number[] {
    const m = this.stats()?.moyenne ?? 0;
    return Array.from({ length: Math.round(m) });
  }

  get emptyStars(): number[] {
    const m = this.stats()?.moyenne ?? 0;
    return Array.from({ length: 5 - Math.round(m) });
  }
}
