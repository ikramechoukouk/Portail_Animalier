import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { CommandeService, Produit } from '../../core/services/commande.service';
import { AuthService } from '../../core/services/auth.service';
import { NavbarComponent } from '../../home/navbar/navbar.component';
import { QuickOrderModalComponent, OrderResult } from '../../account/quick-order-modal/quick-order-modal.component';

export interface CartItem {
  produit: Produit;
  qty: number;
}

@Component({
  selector: 'app-shop-list',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent, QuickOrderModalComponent],
  templateUrl: './shop-list.component.html',
  styleUrl: './shop-list.component.css'
})
export class ShopListComponent implements OnInit {
  private svc     = inject(CommandeService);
  private router  = inject(Router);
  authSvc         = inject(AuthService);

  // ── State signals ─────────────────────────────────────────────
  allProducts    = signal<Produit[]>([]);
  loading        = signal(true);
  error          = signal<string | null>(null);
  sortBy         = signal('default');
  viewMode       = signal<'grid3' | 'grid4' | 'list'>('grid3');
  currentPage    = signal(1);
  cart               = signal<CartItem[]>([]);
  cartOpen           = signal(false);
  showCheckoutModal  = signal(false);
  toastMsg       = signal<string | null>(null);
  favorites      = signal<Set<number>>(new Set());
  searchQuery    = signal('');
  animalType     = signal('Tous');
  priceMin       = signal<number | null>(null);
  priceMax       = signal<number | null>(null);
  stockOnly      = signal(false);
  activePromo    = signal<{ code: string; remise_pct: number | null; titre: string } | null>(null);
  promoOnly      = signal(false);

  private readonly PAGE_SIZE = 12;

  // ── Computed ──────────────────────────────────────────────────
  animalTypes = computed<string[]>(() => {
    const types = [...new Set(
      this.allProducts().map(p => p.categorie?.animal_type?.nom).filter(Boolean) as string[]
    )].sort();
    return ['Tous', ...types];
  });

  filteredProducts = computed<Produit[]>(() => {
    let list = [...this.allProducts()];

    const q = this.searchQuery().toLowerCase().trim();
    if (q) list = list.filter(p =>
      p.nom.toLowerCase().includes(q) || (p.marque || '').toLowerCase().includes(q)
    );

    const at = this.animalType();
    if (at !== 'Tous') list = list.filter(p => p.categorie?.animal_type?.nom === at);

    if (this.stockOnly()) list = list.filter(p => p.stock > 0);
    if (this.promoOnly()) list = list.filter(p => !!p.promo_info);

    const min = this.priceMin();
    const max = this.priceMax();
    if (min !== null) list = list.filter(p => p.prix >= min);
    if (max !== null) list = list.filter(p => p.prix <= max);

    const sort = this.sortBy();
    if (sort === 'price-asc')  list.sort((a, b) => a.prix - b.prix);
    if (sort === 'price-desc') list.sort((a, b) => b.prix - a.prix);
    if (sort === 'name-asc')   list.sort((a, b) => a.nom.localeCompare(b.nom));
    if (sort === 'newest')     list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return list;
  });

  hasFilters = computed<boolean>(() =>
    this.searchQuery().trim() !== '' ||
    this.animalType() !== 'Tous' ||
    this.stockOnly() ||
    this.promoOnly() ||
    this.priceMin() !== null ||
    this.priceMax() !== null
  );

  totalPages = computed<number>(() =>
    Math.max(1, Math.ceil(this.filteredProducts().length / this.PAGE_SIZE))
  );

  paginated = computed<Produit[]>(() => {
    const start = (this.currentPage() - 1) * this.PAGE_SIZE;
    return this.filteredProducts().slice(start, start + this.PAGE_SIZE);
  });

  cartCount = computed<number>(() =>
    this.cart().reduce((sum, item) => sum + item.qty, 0)
  );

  cartTotal = computed<number>(() =>
    this.cart().reduce((sum, item) => {
      const price = item.produit.promo_info?.prix_promo ?? item.produit.prix;
      return sum + Number(price) * item.qty;
    }, 0)
  );

  // ── Cart persistence ──────────────────────────────────────────
  private saveCart(): void {
    localStorage.setItem('petworld_cart', JSON.stringify(this.cart()));
  }

  private loadSavedCart(): void {
    try {
      const raw = localStorage.getItem('petworld_cart');
      if (raw) this.cart.set(JSON.parse(raw));
    } catch { /* ignore */ }
  }

  // ── Lifecycle ─────────────────────────────────────────────────
  ngOnInit(): void {
    this.loadSavedCart();
    try {
      const raw = localStorage.getItem('active_promo');
      if (raw) this.activePromo.set(JSON.parse(raw));
    } catch { /* ignore */ }

    if (this.authSvc.isLoggedIn()) {
      this.svc.getFavorites().subscribe({
        next: (prods) => this.favorites.set(new Set(prods.map(p => p.id))),
        error: () => {}
      });
    }
    this.svc.getCatalogue().subscribe({
      next: (data) => {
        this.allProducts.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger le catalogue. Veuillez réessayer.');
        this.loading.set(false);
      }
    });
  }

  dismissPromo(): void {
    this.activePromo.set(null);
    localStorage.removeItem('active_promo');
  }

  // ── Filter methods ────────────────────────────────────────────
  onSearch(e: Event): void {
    this.searchQuery.set((e.target as HTMLInputElement).value);
    this.currentPage.set(1);
  }

  onPriceMin(e: Event): void {
    const val = (e.target as HTMLInputElement).value;
    this.priceMin.set(val ? +val : null);
    this.currentPage.set(1);
  }

  onPriceMax(e: Event): void {
    const val = (e.target as HTMLInputElement).value;
    this.priceMax.set(val ? +val : null);
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.animalType.set('Tous');
    this.sortBy.set('default');
    this.priceMin.set(null);
    this.priceMax.set(null);
    this.stockOnly.set(false);
    this.promoOnly.set(false);
    this.currentPage.set(1);
  }

  toggleStockOnly(): void {
    this.stockOnly.set(!this.stockOnly());
    this.currentPage.set(1);
  }

  // ── Sort ──────────────────────────────────────────────────────
  setSort(e: Event): void {
    this.sortBy.set((e.target as HTMLSelectElement).value);
    this.currentPage.set(1);
  }

  // ── Pagination ────────────────────────────────────────────────
  setPage(n: number | string): void {
    if (typeof n === 'number') {
      this.currentPage.set(n);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  pages(): (number | string)[] {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const result: (number | string)[] = [];
    result.push(1);
    if (current > 3) result.push('…');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) result.push(i);
    if (current < total - 2) result.push('…');
    result.push(total);
    return result;
  }

  // ── Cart methods ──────────────────────────────────────────────
  addToCart(p: Produit): void {
    if (p.stock === 0) return;
    const current = this.cart();
    const existing = current.find(item => item.produit.id === p.id);
    if (existing) {
      if (existing.qty < p.stock) {
        this.cart.set(current.map(item =>
          item.produit.id === p.id ? { ...item, qty: item.qty + 1 } : item
        ));
      }
    } else {
      this.cart.set([...current, { produit: p, qty: 1 }]);
    }
    this.saveCart();
    this.showToast(`"${p.nom}" ajouté au panier`);
  }

  changeQty(id: number, delta: number, max: number): void {
    const current = this.cart();
    const item = current.find(i => i.produit.id === id);
    if (!item) return;
    const newQty = item.qty + delta;
    if (newQty <= 0) {
      this.removeFromCart(id);
      return;
    }
    if (newQty > max) return;
    this.cart.set(current.map(i =>
      i.produit.id === id ? { ...i, qty: newQty } : i
    ));
    this.saveCart();
  }

  removeFromCart(id: number): void {
    this.cart.update(items => items.filter(i => i.produit.id !== id));
    this.saveCart();
  }

  inCart(id: number): boolean {
    return this.cart().some(i => i.produit.id === id);
  }

  // ── Favorites ────────────────────────────────────────────────
  isFavorite(id: number): boolean {
    return this.favorites().has(id);
  }

  toggleFavorite(p: Produit): void {
    if (!this.authSvc.isLoggedIn()) { this.router.navigate(['/login']); return; }
    if (this.isFavorite(p.id)) {
      this.svc.removeFavorite(p.id).subscribe({
        next: () => this.favorites.update(s => { const n = new Set(s); n.delete(p.id); return n; }),
        error: () => {}
      });
    } else {
      this.svc.addFavorite(p.id).subscribe({
        next: () => this.favorites.update(s => new Set([...s, p.id])),
        error: () => {}
      });
    }
  }

  // ── Checkout ──────────────────────────────────────────────────
  goToCheckout(): void {
    this.cartOpen.set(false);
    this.showCheckoutModal.set(true);
  }

  onCheckoutModalClosed(result: OrderResult | null): void {
    this.showCheckoutModal.set(false);
    if (result) {
      this.cart.set([]);
      localStorage.removeItem('petworld_cart');
      localStorage.removeItem('petworld_checkout_cart');
    }
  }

  // ── UI helpers ────────────────────────────────────────────────
  toggleCart(): void { this.cartOpen.update(v => !v); }

  showToast(msg: string): void {
    this.toastMsg.set(msg);
    setTimeout(() => this.toastMsg.set(null), 2500);
  }

  imageUrl(p: Produit): string {
    if (!p.image) return '';
    if (p.image.startsWith('http')) return p.image;
    return `http://127.0.0.1:8000${p.image}`;
  }

  stockLabel(stock: number): string {
    if (stock === 0) return 'Épuisé';
    if (stock <= 5) return `${stock} restants`;
    return 'En stock';
  }

  stockClass(stock: number): string {
    if (stock === 0) return 'badge-out';
    if (stock <= 5) return 'badge-low';
    return 'badge-in';
  }
}
