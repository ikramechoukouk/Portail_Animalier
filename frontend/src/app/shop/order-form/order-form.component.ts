import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommandeService, Produit } from '../../core/services/commande.service';
import { AuthService } from '../../core/services/auth.service';

export interface CartCheckoutItem {
  produit: Produit;
  qty: number;
}

@Component({
  selector: 'app-order-form',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './order-form.component.html',
  styleUrl: './order-form.component.css'
})
export class OrderFormComponent implements OnInit {
  private route   = inject(ActivatedRoute);
  public  router  = inject(Router);
  private svc     = inject(CommandeService);
  private authSvc = inject(AuthService);

  // ── Single-product mode ──────────────────────────────────────
  produitId : number | null = null;
  produit   : Produit | null = null;
  quantite  = 1;

  // ── Cart mode ────────────────────────────────────────────────
  isCartMode  = false;
  cartItems: CartCheckoutItem[] = [];

  // ── Shared fields ────────────────────────────────────────────
  adresse_livraison = '';
  numero_telephone  = '';
  loading        = false;
  productLoading = false;
  error          = '';

  ngOnInit() {
    // 0. Auth guard — redirect to login if not authenticated
    if (!this.authSvc.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    // 1. Single-product mode via query param — takes priority over cart
    const id = Number(this.route.snapshot.queryParamMap.get('produit'));
    if (id) {
      this.produitId = id;
      this.loadProduit(id);
      return;
    }

    // 2. Cart checkout (from shop-list "Commander" button)
    const raw = localStorage.getItem('petworld_checkout_cart');
    if (raw) {
      try {
        const items: CartCheckoutItem[] = JSON.parse(raw);
        if (items && items.length > 0) {
          this.isCartMode = true;
          this.cartItems  = items;
          return;
        }
      } catch { /* ignore parse errors */ }
    }

    this.error = 'Aucun produit sélectionné';
  }

  loadProduit(id: number) {
    // Try the cache written by product-detail before redirecting to login
    const cached = localStorage.getItem('checkout_product');
    if (cached) {
      try {
        const p: Produit = JSON.parse(cached);
        if (p.id === id) {
          this.produit = p;
          localStorage.removeItem('checkout_product');
          return;              // instant — no spinner needed
        }
      } catch { /* ignore */ }
    }

    // Fallback: fetch from API
    this.productLoading = true;
    this.svc.getProduit(id).subscribe({
      next : (data) => {
        this.produit        = data;
        this.productLoading = false;
        if (data.stock === 0) this.error = 'Ce produit n\'est plus disponible';
      },
      error: () => {
        this.productLoading = false;
        this.error = 'Produit introuvable';
      }
    });
  }

  submit() {
    if (!this.adresse_livraison.trim() || !this.numero_telephone.trim()) {
      this.error = 'Veuillez remplir tous les champs correctement';
      return;
    }

    let items: { produit_id: number; quantite: number }[];

    if (this.isCartMode) {
      if (this.cartItems.length === 0) {
        this.error = 'Votre panier est vide';
        return;
      }
      items = this.cartItems.map(i => ({ produit_id: i.produit.id, quantite: i.qty }));
    } else {
      if (!this.produitId || !this.produit || this.produit.stock === 0 || this.quantite < 1) {
        this.error = 'Veuillez remplir tous les champs correctement';
        return;
      }
      items = [{ produit_id: this.produitId, quantite: this.quantite }];
    }

    this.loading = true;
    this.error   = '';

    this.svc.createStripeSession({
      items,
      telephone: this.numero_telephone,
      adresse  : this.adresse_livraison,
    }).subscribe({
      next: (res) => {
        localStorage.removeItem('petworld_checkout_cart');
        localStorage.removeItem('petworld_cart');
        window.location.href = res.checkout_url;
      },
      error: (err) => {
        this.error   = err.error?.detail || 'Impossible de créer la session de paiement';
        this.loading = false;
      }
    });
  }

  goBack() {
    if (this.isCartMode) {
      this.router.navigate(['/shop']);
    } else {
      this.router.navigate(['/shop/product', this.produitId]);
    }
  }

  decrementQty() { this.quantite = Math.max(1, this.quantite - 1); }
  incrementQty() { this.quantite = Math.min(this.maxQty, this.quantite + 1); }

  get maxQty()   { return this.produit?.stock || 0; }

  get totalTTC() {
    if (this.isCartMode) {
      return this.cartItems.reduce((sum, item) => sum + Number(item.produit.prix) * item.qty, 0);
    }
    return Number(this.produit?.prix || 0) * this.quantite;
  }

  get totalItems() {
    return this.cartItems.reduce((sum, item) => sum + item.qty, 0);
  }

  imageUrl(p?: Produit | null): string {
    const src = p ?? this.produit;
    if (!src?.image) return '';
    if (src.image.startsWith('http')) return src.image;
    return `http://127.0.0.1:8000${src.image}`;
  }
}
