// client-dashboard.component.ts
import { Component, OnInit, inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { CommandeService, Commande, Produit } from '../../core/services/commande.service';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { QuickOrderModalComponent, OrderResult } from '../quick-order-modal/quick-order-modal.component';

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, QuickOrderModalComponent],
  templateUrl: './client-dashboard.component.html',
  styleUrls: ['./client-dashboard.component.css']
})
export class ClientDashboardComponent implements OnInit {
  private platformId  = inject(PLATFORM_ID);
  private svc         = inject(CommandeService);
  private loyaltySvc  = inject(LoyaltyService);
  private router      = inject(Router);

  username            = signal('Client');
  recommendations     = signal<Produit[]>([]);
  recommendReason     = signal<'based_on_history' | 'popular' | 'newest'>('popular');
  allProducts         = signal<Produit[]>([]);
  derniereCommande    = signal<Commande | null>(null);
  totalCommandes      = signal(0);
  loadingReco         = signal(true);
  loadingAll          = signal(true);
  loadingCommandes    = signal(true);

  nouveautes    = signal<Produit[]>([]);
  promoProducts = computed<Produit[]>(() =>
    this.allProducts().filter(p => !!p.promo_info)
  );
  favorites     = signal<Set<number>>(new Set());
  loyaltyPoints = signal(0);
  loyaltyTier   = signal('BRONZE');

  // Modal
  selectedProduit = signal<Produit | null>(null);
  showModal       = signal(false);

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.username.set(localStorage.getItem('username') || 'Client');
    }

    // Recommandations personnalisées
    this.svc.getRecommendations().subscribe({
      next: (res) => {
        this.recommendations.set(res.products);
        this.recommendReason.set(res.reason as 'based_on_history' | 'popular' | 'newest');
        this.loadingReco.set(false);
      },
      error: () => {
        // Fallback: catalogue standard
        this.svc.getCatalogue().subscribe({
          next: (data) => { this.recommendations.set(data.slice(0, 8)); this.loadingReco.set(false); },
          error: () => this.loadingReco.set(false)
        });
      }
    });

    // Tous les produits (catalogue complet)
    this.svc.getCatalogue().subscribe({
      next: (data) => {
        this.allProducts.set(data);
        const newest = [...data].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        this.nouveautes.set(newest.slice(0, 8));
        this.loadingAll.set(false);
      },
      error: () => this.loadingAll.set(false)
    });

    this.loadCommandes();
    this.loyaltySvc.getMyLoyalty().subscribe({
      next: d => { this.loyaltyPoints.set(d.points); this.loyaltyTier.set(d.tier); },
      error: () => {}
    });
    this.svc.getFavorites().subscribe({
      next: (prods) => this.favorites.set(new Set(prods.map(p => p.id))),
      error: () => {}
    });
  }

  loadCommandes() {
    this.loadingCommandes.set(true);
    this.svc.getMesCommandes().subscribe({
      next: (cmds) => {
        this.totalCommandes.set(cmds.length);
        if (cmds.length > 0) {
          const sorted = [...cmds].sort(
            (a, b) => new Date(b.date_creation).getTime() - new Date(a.date_creation).getTime()
          );
          this.derniereCommande.set(sorted[0]);
        }
        this.loadingCommandes.set(false);
      },
      error: () => this.loadingCommandes.set(false)
    });
  }

  goToProduct(produit: Produit) {
    this.router.navigate(['/shop/product', produit.id]);
  }

  addToCart(produit: Produit, event: Event) {
    event.stopPropagation();
    try {
      const raw = localStorage.getItem('petworld_cart');
      const cart: { produit: Produit; qty: number }[] = raw ? JSON.parse(raw) : [];
      const existing = cart.find(i => i.produit.id === produit.id);
      existing ? existing.qty++ : cart.push({ produit, qty: 1 });
      localStorage.setItem('petworld_cart', JSON.stringify(cart));
      window.dispatchEvent(new StorageEvent('storage', { key: 'petworld_cart' }));
      // visual feedback on the button
      this.cartFeedback.update(s => { const n = new Set(s); n.add(produit.id); return n; });
      setTimeout(() => this.cartFeedback.update(s => { const n = new Set(s); n.delete(produit.id); return n; }), 2000);
    } catch {}
  }

  cartFeedback = signal<Set<number>>(new Set());

  openOrderModal(produit: Produit) {
    this.selectedProduit.set(produit);
    this.showModal.set(true);
  }

  onModalClosed(result: OrderResult | null) {
    this.showModal.set(false);
    this.selectedProduit.set(null);
    if (result) {
      this.loadCommandes(); // rafraîchit le compteur + dernière commande
    }
  }

  isFavorite(id: number): boolean {
    return this.favorites().has(id);
  }

  toggleFavorite(produit: Produit, event: Event) {
    event.stopPropagation();
    if (this.isFavorite(produit.id)) {
      this.svc.removeFavorite(produit.id).subscribe({
        next: () => this.favorites.update(s => { const n = new Set(s); n.delete(produit.id); return n; })
      });
    } else {
      this.svc.addFavorite(produit.id).subscribe({
        next: () => this.favorites.update(s => new Set([...s, produit.id]))
      });
    }
  }

  imageUrl(produit: Produit): string {
    if (!produit.image) return '';
    return produit.image.startsWith('http') ? produit.image : `http://127.0.0.1:8000${produit.image}`;
  }

  trackingSteps(statut: string): { label: string; done: boolean; active: boolean }[] {
    const all = [
      { key: 'EN_ATTENTE',     label: 'Confirmée' },
      { key: 'EN_PREPARATION', label: 'Préparée'  },
      { key: 'EXPEDIEE',       label: 'En route'  },
      { key: 'LIVREE',         label: 'Livrée'    },
    ];
    const idx = all.findIndex(s => s.key === statut);
    return all.map((s, i) => ({ label: s.label, done: i < idx, active: i === idx }));
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  statutLabel(s: string) {
    const m: Record<string, string> = {
      EN_ATTENTE: 'En attente', PAIEMENT_CONFIRME: 'Paiement confirmé',
      EN_PREPARATION: 'En préparation', EXPEDIEE: 'En route',
      LIVREE: 'Livrée', ANNULEE: 'Annulée',
    };
    return m[s] || s;
  }

  tierLabel(tier: string) {
    return { BRONZE: 'Bronze', SILVER: 'Silver', GOLD: 'Gold', PLATINE: 'Platine' }[tier] ?? tier;
  }

  onImgError(event: Event) {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    const wrap = img.parentElement;
    if (wrap) {
      wrap.style.background = '#f0f0f5';
      wrap.innerHTML += '<span style="font-size:40px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)">🐾</span>';
    }
  }
}
