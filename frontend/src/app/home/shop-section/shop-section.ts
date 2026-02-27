import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Product {
  title: string;
  price: number;
  oldPrice?: number;
  image: string;
  rating: number;
  reviews: number;
  badge?: string;
}

@Component({
  selector: 'app-shop-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './shop-section.html',
  styleUrl: './shop-section.css'
})
export class ShopSectionComponent {

  categories = ['Chien', 'Chat', 'Lapin', 'Oiseau', 'Poisson', 'Hamster'];
  activeCategory = 'Chien';

  filters = ['Tous', 'Alimentation', 'Accessoires', 'Jouets', 'Soins'];
  activeFilter = 'Tous';

  products: Product[] = [
    {
      title: 'Nourriture Premium Bio',
      price: 28.99,
      oldPrice: 35.99,
      image: 'assets/shop1.jpg',
      rating: 4.8,
      reviews: 324,
      badge: 'Bestseller'
    },
    {
      title: 'Collier & Laisse Cuir',
      price: 45.00,
      image: 'assets/shop2.jpg',
      rating: 4.9,
      reviews: 187,
      badge: 'Nouveau'
    },
    {
      title: 'Harnais Ergonomique',
      price: 38.00,
      oldPrice: 48.00,
      image: 'assets/shop3.jpg',
      rating: 4.9,
      reviews: 98,
      badge: 'Premium'
    }
  ];

  setCategory(cat: string) {
    this.activeCategory = cat;
  }

  setFilter(filter: string) {
    this.activeFilter = filter;
  }
}
