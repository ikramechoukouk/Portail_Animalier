import { Component, ViewEncapsulation } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterModule } from '@angular/router';

interface Animal {
  id: number;
  name: string;
  image: string;
  species: string;
  breed: string;
  age: string;
  location: string;
  status: 'available' | 'reserved';
  isFavorite: boolean;
}

@Component({
  selector: 'app-adopt-animals',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './adopt-animals.component.html',
  styleUrls: ['./adopt-animals.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class AdoptAnimalsComponent {
  animals: Animal[] = [
    {
      id: 1,
      name: 'Max',
      image: 'assets/adopt1.jpg',
      species: 'Chien',
      breed: 'Labrador Retriever',
      age: '2 ans',
      location: 'Tunis',
      status: 'available',
      isFavorite: false
    },
    {
      id: 2,
      name: 'Luna',
      image: 'assets/adoptdog2.jpg',
      species: 'Chat',
      breed: 'Persan',
      age: '1 an',
      location: 'Ariana',
      status: 'reserved',
      isFavorite: true
    },
    {
      id: 3,
      name: 'Rocky',
      image: 'assets/adoptcat2.jpg',
      species: 'Chien',
      breed: 'Golden Retriever',
      age: '3 ans',
      location: 'Sfax',
      status: 'available',
      isFavorite: false
    },
    {
      id: 4,
      name: 'Milo',
      image: 'assets/adopt1.jpg',
      species: 'Chat',
      breed: 'Siamois',
      age: '6 mois',
      location: 'Sousse',
      status: 'available',
      isFavorite: true
    },
    {
      id: 5,
      name: 'Bella',
      image: 'assets/adoptdog2.jpg',
      species: 'Chien',
      breed: 'Berger Allemand',
      age: '4 ans',
      location: 'Bizerte',
      status: 'reserved',
      isFavorite: false
    },
    {
      id: 6,
      name: 'Leo',
      image: 'assets/adoptcat2.jpg',
      species: 'Chat',
      breed: 'Maine Coon',
      age: '1 an',
      location: 'Monastir',
      status: 'available',
      isFavorite: true
    },
    {
      id: 7,
      name: 'Charlie',
      image: 'assets/adopt1.jpg',
      species: 'Chien',
      breed: 'Bulldog Français',
      age: '2 ans',
      location: 'Gabès',
      status: 'available',
      isFavorite: false
    },
    {
      id: 8,
      name: 'Daisy',
      image: 'assets/adoptdog2.jpg',
      species: 'Chat',
      breed: 'Sphynx',
      age: '5 mois',
      location: 'Kairouan',
      status: 'available',
      isFavorite: false
    }
  ];

  toggleFavorite(animal: Animal) {
    animal.isFavorite = !animal.isFavorite;
  }

  getStatusBadgeClass(status: Animal['status']) {
    return status === 'available' ? 'bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold' : 'bg-gray-500 text-white px-3 py-1 rounded-full text-xs font-semibold';
  }

  getStatusLabel(status: Animal['status']) {
    return status === 'available' ? 'Disponible' : 'Réservé';
  }
}
