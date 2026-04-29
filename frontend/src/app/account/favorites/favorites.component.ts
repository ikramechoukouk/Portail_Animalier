import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CommandeService, Produit } from '../../core/services/commande.service';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './favorites.component.html',
  styleUrl: './favorites.component.css'
})
export class FavoritesComponent implements OnInit {
  private svc = inject(CommandeService);

  products = signal<Produit[]>([]);
  loading  = signal(true);
  removing = signal<number | null>(null);

  ngOnInit() {
    this.svc.getFavorites().subscribe({
      next: (data) => { this.products.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  remove(p: Produit) {
    this.removing.set(p.id);
    this.svc.removeFavorite(p.id).subscribe({
      next: () => {
        this.products.update(list => list.filter(x => x.id !== p.id));
        this.removing.set(null);
      },
      error: () => this.removing.set(null)
    });
  }

  imageUrl(p: Produit): string {
    if (!p.image) return '';
    return p.image.startsWith('http') ? p.image : `http://127.0.0.1:8000${p.image}`;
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
