import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../core/services/product.service';
import { Produit, AnimalType, Categorie } from '../../core/models';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="catalogue">
      <!-- Hero -->
      <div class="hero">
        <h1>🐾 Notre Catalogue</h1>
        <p>Découvrez tous nos produits pour vos animaux</p>
      </div>

      <!-- Filters -->
      <div class="filters">
        <div class="filter-group">
          <label>Type d'animal</label>
          <div class="chips">
            <button class="chip" [class.active]="selectedAnimal() === null"
              (click)="selectedAnimal.set(null)">Tous</button>
            @for (a of animalTypes(); track a.id) {
              <button class="chip" [class.active]="selectedAnimal()?.id === a.id"
                (click)="filterByAnimal(a)">
                {{ a.emoji }} {{ a.nom }}
              </button>
            }
          </div>
        </div>

        @if (filteredCategories().length > 0) {
          <div class="filter-group">
            <label>Catégorie</label>
            <div class="chips">
              <button class="chip" [class.active]="selectedCat() === null"
                (click)="selectedCat.set(null)">Toutes</button>
              @for (c of filteredCategories(); track c.id) {
                <button class="chip" [class.active]="selectedCat()?.id === c.id"
                  (click)="selectedCat.set(c)">{{ c.nom }}</button>
              }
            </div>
          </div>
        }

        <div class="filter-group search-group">
          <input type="text" [(ngModel)]="searchQuery" placeholder="🔍 Rechercher un produit..." class="search-input" />
        </div>
      </div>

      <!-- Products grid -->
      @if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Chargement du catalogue...</p>
        </div>
      } @else if (displayedProducts().length === 0) {
        <div class="empty">
          <span>🔍</span>
          <p>Aucun produit trouvé</p>
        </div>
      } @else {
        <div class="products-count">{{ displayedProducts().length }} produit(s) trouvé(s)</div>
        <div class="products-grid">
          @for (p of displayedProducts(); track p.id) {
            <div class="product-card">
              <div class="product-image">
                @if (p.image) {
                  <img [src]="'http://localhost:8000' + p.image" [alt]="p.nom" />
                } @else {
                  <div class="no-image">🐾</div>
                }
                @if (p.stock === 0) {
                  <span class="badge-out">Rupture</span>
                }
              </div>
              <div class="product-info">
                <span class="product-cat">{{ p.categorie.nom }}</span>
                <h3>{{ p.nom }}</h3>
                @if (p.marque) { <span class="product-brand">{{ p.marque }}</span> }
                <p class="product-desc">{{ p.description | slice:0:80 }}{{ p.description.length > 80 ? '...' : '' }}</p>
                <div class="product-footer">
                  <span class="product-price">{{ p.prix }} DZD</span>
                  <span class="product-stock" [class.low]="p.stock < 10">
                    {{ p.stock > 0 ? 'En stock (' + p.stock + ')' : 'Épuisé' }}
                  </span>
                </div>
                @if (p.poids) { <span class="product-weight">⚖️ {{ p.poids }}</span> }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .catalogue { max-width: 1400px; margin: 0 auto; padding: 2rem; background: #0f0f23; min-height: 100vh; }
    .hero {
      text-align: center; padding: 3rem 0 2rem;
    }
    .hero h1 { color: #fff; font-size: 2.5rem; margin: 0 0 0.5rem; }
    .hero p { color: #a8b2d8; font-size: 1.1rem; }
    .filters {
      background: #16213e; border-radius: 12px; padding: 1.5rem;
      margin-bottom: 2rem; display: flex; flex-direction: column; gap: 1rem;
    }
    .filter-group label { display: block; color: #a8b2d8; font-size: 0.82rem; margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .chip {
      padding: 0.35rem 0.9rem; border-radius: 20px;
      background: rgba(168,178,216,0.08); border: 1px solid rgba(168,178,216,0.15);
      color: #a8b2d8; font-size: 0.85rem; cursor: pointer; transition: all 0.2s;
    }
    .chip:hover { border-color: #e94560; color: #fff; }
    .chip.active { background: #e94560; border-color: #e94560; color: #fff; }
    .search-input {
      width: 100%; max-width: 400px; padding: 0.65rem 1rem;
      background: rgba(15,15,35,0.8); border: 1px solid rgba(168,178,216,0.2);
      border-radius: 8px; color: #fff; font-size: 0.95rem; box-sizing: border-box;
    }
    .search-input:focus { outline: none; border-color: #e94560; }
    .products-count { color: #a8b2d8; font-size: 0.88rem; margin-bottom: 1rem; }
    .products-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 1.5rem;
    }
    .product-card {
      background: #16213e; border-radius: 12px; overflow: hidden;
      border: 1px solid rgba(168,178,216,0.1); transition: transform 0.2s, box-shadow 0.2s;
    }
    .product-card:hover { transform: translateY(-4px); box-shadow: 0 12px 40px rgba(0,0,0,0.3); border-color: rgba(233,69,96,0.3); }
    .product-image { height: 200px; position: relative; overflow: hidden; background: #0f0f23; }
    .product-image img { width: 100%; height: 100%; object-fit: cover; }
    .no-image { display: flex; align-items: center; justify-content: center; height: 100%; font-size: 3rem; }
    .badge-out {
      position: absolute; top: 0.5rem; right: 0.5rem;
      background: rgba(233,69,96,0.9); color: #fff;
      padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 0.75rem;
    }
    .product-info { padding: 1rem; }
    .product-cat { font-size: 0.75rem; color: #e94560; text-transform: uppercase; letter-spacing: 0.05em; }
    h3 { color: #fff; font-size: 1rem; margin: 0.3rem 0; }
    .product-brand { font-size: 0.8rem; color: #a8b2d8; display: block; margin-bottom: 0.4rem; }
    .product-desc { color: #8892a4; font-size: 0.85rem; line-height: 1.5; margin: 0.5rem 0; }
    .product-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 0.75rem; }
    .product-price { color: #e94560; font-size: 1.1rem; font-weight: 700; }
    .product-stock { font-size: 0.78rem; color: #4caf50; }
    .product-stock.low { color: #ff9800; }
    .product-weight { font-size: 0.78rem; color: #a8b2d8; display: block; margin-top: 0.4rem; }
    .loading { display: flex; flex-direction: column; align-items: center; padding: 4rem; color: #a8b2d8; gap: 1rem; }
    .spinner {
      width: 40px; height: 40px; border: 3px solid rgba(233,69,96,0.2);
      border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .empty { text-align: center; padding: 4rem; color: #a8b2d8; }
    .empty span { font-size: 3rem; display: block; margin-bottom: 1rem; }
  `]
})
export class CatalogueComponent implements OnInit {
  private productService = inject(ProductService);

  products = signal<Produit[]>([]);
  animalTypes = signal<AnimalType[]>([]);
  categories = signal<Categorie[]>([]);
  loading = signal(true);

  selectedAnimal = signal<AnimalType | null>(null);
  selectedCat = signal<Categorie | null>(null);
  searchQuery = '';

  filteredCategories = computed(() => {
    const a = this.selectedAnimal();
    if (!a) return this.categories();
    return this.categories().filter(c => c.animal_type.id === a.id);
  });

  displayedProducts = computed(() => {
    let list = this.products();
    const animal = this.selectedAnimal();
    const cat = this.selectedCat();
    const q = this.searchQuery?.toLowerCase();

    if (animal) list = list.filter(p => p.categorie.animal_type.id === animal.id);
    if (cat) list = list.filter(p => p.categorie.id === cat.id);
    if (q) list = list.filter(p =>
      p.nom.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.marque?.toLowerCase().includes(q)
    );
    return list;
  });

  ngOnInit() {
    this.productService.getAnimalTypes().subscribe(t => this.animalTypes.set(t));
    this.productService.getCategories().subscribe(c => this.categories.set(c));
    this.productService.getCatalogue().subscribe({
      next: p => { this.products.set(p); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  filterByAnimal(a: AnimalType) {
    this.selectedAnimal.set(a);
    this.selectedCat.set(null);
  }
}
