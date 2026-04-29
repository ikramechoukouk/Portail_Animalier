import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CommandeService, Produit } from '../../core/services/commande.service';

@Component({
  selector: 'app-shop-section',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './shop-section.html',
  styleUrl: './shop-section.css'
})
export class ShopSectionComponent implements OnInit {
  private svc = inject(CommandeService);

  allProducts = signal<Produit[]>([]);
  loading     = signal(true);

  ngOnInit() {
    this.svc.getCatalogue().subscribe({
      next: (data) => { this.allProducts.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  topProducts(): Produit[] {
    return this.allProducts().slice(0, 6);
  }

  imageUrl(p: Produit): string {
    if (!p.image) return '';
    if (p.image.startsWith('http')) return p.image;
    return `http://127.0.0.1:8000${p.image}`;
  }
}
