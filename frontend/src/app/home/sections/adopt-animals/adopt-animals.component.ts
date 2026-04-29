import { Component, inject, signal, computed, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdoptionService } from '../../../core/services/adoption.service';
import { AnimalAdoption } from '../../../core/models';

@Component({
  selector: 'app-adopt-animals',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './adopt-animals.component.html',
  styleUrls: ['./adopt-animals.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class AdoptAnimalsComponent implements OnInit {
  private svc = inject(AdoptionService);

  allAnimals    = signal<AnimalAdoption[]>([]);
  loading       = signal(true);
  searchTerm    = signal('');
  activeSpecies = signal('Tous');

  species = computed(() => {
    const list = [...new Set(this.allAnimals().map(a => a.espece).filter(Boolean))] as string[];
    return ['Tous', ...list.sort()];
  });

  filteredAnimals = computed(() => {
    let animals = this.allAnimals();

    const sp = this.activeSpecies();
    if (sp !== 'Tous') {
      animals = animals.filter(a => a.espece === sp);
    }

    const search = this.searchTerm().toLowerCase().trim();
    if (search) {
      animals = animals.filter(a =>
        a.nom.toLowerCase().includes(search) ||
        a.espece.toLowerCase().includes(search) ||
        (a.description || '').toLowerCase().includes(search)
      );
    }

    return animals.slice(0, 3);
  });

  ngOnInit() {
    this.svc.getAnimalsDisponibles().subscribe({
      next: (data) => { this.allAnimals.set(data); this.loading.set(false); },
      error: ()     => this.loading.set(false)
    });
  }

  hasFilters(): boolean {
    return this.activeSpecies() !== 'Tous' || this.searchTerm().trim() !== '';
  }

  resetFilters() {
    this.activeSpecies.set('Tous');
    this.searchTerm.set('');
  }

  photoUrl(a: AnimalAdoption): string {
    if (!a.photo) return 'assets/adopt1.jpg';
    if (a.photo.startsWith('http')) return a.photo;
    return `http://127.0.0.1:8000${a.photo}`;
  }
}
