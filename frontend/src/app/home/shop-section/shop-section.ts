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

  categories = ['Tous', 'Chien', 'Chat'];
  activeCategory = 'Tous';

  filters = ['Tous', 'Alimentation', 'Accessoires', 'Jouets', 'Soins'];
  activeFilter = 'Tous';

  products: Product[] = [
    {
      title: 'Nourriture Chien Premium Bio',
      price: 28.99,
      oldPrice: 35.99,
      image: 'assets/shop1.jpg',
      rating: 4.8,
      reviews: 324,
      badge: 'Pour Chien'
    },
    {
      title: 'Jouet Chat Interactif',
      price: 22.50,
      image: 'assets/shop2.jpg',
      rating: 4.9,
      reviews: 187,
      badge: 'Pour Chat'
    },
    {
      title: 'Harnais Oiseau Confort',
      price: 38.00,
      oldPrice: 48.00,
      image: 'assets/shop3.jpg',
      rating: 4.9,
      reviews: 98,
      badge: 'Pour Oiseaux'
    }
  ];

  setCategory(cat: string) {
    this.activeCategory = cat;
  }

  setFilter(filter: string) {
    this.activeFilter = filter;
  }
}