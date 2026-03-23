import { Component, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';

interface SpecialOffer {
  id: number;
  image: string;
  title: string;
  currentPrice: number;
  oldPrice: number;
  discountBadge: string;
  statusBadge: string;
}

@Component({
  selector: 'app-special-offers',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './special-offers.component.html',
  styleUrls: ['./special-offers.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class SpecialOffersComponent {
  currentIndex = 0;
  offers: SpecialOffer[] = [
    {
      id: 1,
      image: 'assets/shop1.jpg',
      title: 'Nourriture Premium Chien',
      currentPrice: 29.99,
      oldPrice: 39.99,
      discountBadge: '-25%',
      statusBadge: 'Best Seller'
    },
    {
      id: 2,
      image: 'assets/shop2.jpg',
      title: 'Jouets Interactifs Chat',
      currentPrice: 19.99,
      oldPrice: 29.99,
      discountBadge: 'Éco',
      statusBadge: 'Nouveau'
    },
    {
      id: 3,
      image: 'assets/shop3.jpg',
      title: 'Soin Peau Sensible',
      currentPrice: 24.99,
      oldPrice: 34.99,
      discountBadge: '-20%',
      statusBadge: 'Populaire'
    }
  ];

  constructor() {
    setInterval(() => {
      this.nextSlide();
    }, 3000);
  }

  prevSlide() {
    this.currentIndex = (this.currentIndex - 1 + this.offers.length) % this.offers.length;
  }

  nextSlide() {
    this.currentIndex = (this.currentIndex + 1) % this.offers.length;
  }

  get transformValue() {
    return `translateX(-${this.currentIndex * 33.33}%)`;
  }
}
