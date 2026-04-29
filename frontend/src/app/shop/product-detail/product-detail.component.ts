import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { CommandeService, Produit } from '../../core/services/commande.service';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { ProductComment } from '../../core/models';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css'
})
export class ProductDetailComponent implements OnInit {
  private route   = inject(ActivatedRoute);
  private router  = inject(Router);
  private svc     = inject(CommandeService);
  private prodSvc = inject(ProductService);
  private auth    = inject(AuthService);

  product        = signal<Produit | null>(null);
  loading        = signal(true);
  error          = signal('');
  showAuthBanner = signal(false);

  // Comments
  comments       = signal<ProductComment[]>([]);
  newComment     = signal('');
  replyingTo     = signal<ProductComment | null>(null);
  commentLoading = signal(false);
  commentError   = signal('');

  // Likes
  likesCount  = signal(0);
  userLiked   = signal(false);
  likeLoading = signal(false);

  // Cart feedback
  cartAdded = signal(false);

  // Replies expanded state (set of comment IDs)
  expandedReplies = signal<Set<number>>(new Set());

  isLoggedIn = this.auth.isLoggedIn;

  private productId = 0;

  ngOnInit() {
    this.productId = Number(this.route.snapshot.paramMap.get('id'));
    if (this.productId) {
      this.svc.getProduit(this.productId).subscribe({
        next : (data) => {
          this.product.set(data);
          this.likesCount.set((data as any).likes_count ?? 0);
          this.userLiked.set((data as any).user_liked ?? false);
          this.loading.set(false);
        },
        error: () => { this.error.set('Produit non trouvé'); this.loading.set(false); }
      });
      this.loadComments();
    }
  }

  loadComments() {
    this.prodSvc.getComments(this.productId).subscribe({
      next: (data) => this.comments.set(data),
      error: () => {}
    });
  }

  startReply(comment: ProductComment) {
    this.replyingTo.set(comment);
    this.newComment.set(`@${comment.username} `);
    // auto-expand replies of this comment
    const s = new Set(this.expandedReplies());
    s.add(comment.id);
    this.expandedReplies.set(s);
  }

  cancelReply() {
    this.replyingTo.set(null);
    this.newComment.set('');
  }

  toggleReplies(commentId: number) {
    const s = new Set(this.expandedReplies());
    s.has(commentId) ? s.delete(commentId) : s.add(commentId);
    this.expandedReplies.set(s);
  }

  isExpanded(commentId: number) {
    return this.expandedReplies().has(commentId);
  }

  submitComment() {
    const content = this.newComment().trim();
    if (!content) return;
    if (!this.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { next: `/shop/product/${this.productId}` } });
      return;
    }
    this.commentLoading.set(true);
    this.commentError.set('');
    const parentId = this.replyingTo()?.id;
    this.prodSvc.addComment(this.productId, content, parentId).subscribe({
      next: (c) => {
        if (parentId) {
          // Add reply inside parent comment
          this.comments.update(arr => arr.map(cm =>
            cm.id === parentId
              ? { ...cm, replies: [...(cm.replies ?? []), { id: c.id, user: c.user, username: c.username, content: c.content, created_at: c.created_at }] }
              : cm
          ));
        } else {
          this.comments.update(arr => [c, ...arr]);
        }
        this.newComment.set('');
        this.replyingTo.set(null);
        this.commentLoading.set(false);
      },
      error: () => {
        this.commentError.set('Erreur lors de l\'envoi du commentaire.');
        this.commentLoading.set(false);
      }
    });
  }

  toggleLike() {
    if (!this.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { next: `/shop/product/${this.productId}` } });
      return;
    }
    this.likeLoading.set(true);
    if (this.userLiked()) {
      this.prodSvc.unlikeProduct(this.productId).subscribe({
        next: (r) => { this.likesCount.set(r.likes_count); this.userLiked.set(false); this.likeLoading.set(false); },
        error: () => this.likeLoading.set(false)
      });
    } else {
      this.prodSvc.likeProduct(this.productId).subscribe({
        next: (r) => { this.likesCount.set(r.likes_count); this.userLiked.set(true); this.likeLoading.set(false); },
        error: () => this.likeLoading.set(false)
      });
    }
  }

  addToCart() {
    const p = this.product();
    if (!p) return;
    try {
      const raw = localStorage.getItem('petworld_cart');
      const cart: { produit: Produit; qty: number }[] = raw ? JSON.parse(raw) : [];
      const existing = cart.find(i => i.produit.id === p.id);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({ produit: p, qty: 1 });
      }
      localStorage.setItem('petworld_cart', JSON.stringify(cart));
      window.dispatchEvent(new StorageEvent('storage', { key: 'petworld_cart' }));
      this.cartAdded.set(true);
      setTimeout(() => this.cartAdded.set(false), 2500);
    } catch {}
  }

  buy() {
    const p = this.product();
    if (!p) return;
    if (!this.isLoggedIn()) {
      localStorage.setItem('checkout_product', JSON.stringify(p));
      this.showAuthBanner.set(true);
      setTimeout(() => {
        this.router.navigate(['/login'], {
          queryParams: { next: `/shop/checkout?produit=${p.id}`, msg: '' }
        });
      }, 2000);
      return;
    }
    localStorage.setItem('checkout_product', JSON.stringify(p));
    this.router.navigate(['/shop/checkout'], { queryParams: { produit: p.id } });
  }

  imageUrl(): string {
    const p = this.product();
    if (!p?.image) return '';
    if (p.image.startsWith('http')) return p.image;
    return `http://127.0.0.1:8000${p.image}`;
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  redirectToLogin() {
  this.router.navigate(['/login'], { 
    queryParams: { next: `/shop/product/${this.productId}` } 
  });
}
}
