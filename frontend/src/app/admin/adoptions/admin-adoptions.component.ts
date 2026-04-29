import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdoptionService } from '../../core/services/adoption.service';
import { AnimalAdoption } from '../../core/models';

@Component({
  selector: 'app-admin-adoptions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-adoptions.component.html'
})
export class AdminAdoptionsComponent implements OnInit {
  private svc = inject(AdoptionService);

  animals  = signal<AnimalAdoption[]>([]);
  loading  = signal(true);
  error    = signal('');
  search   = signal('');
  filter   = signal<'ALL' | 'DISPONIBLE' | 'ADOPTE'>('ALL');

  successMsg = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.svc.getAnimalsDisponibles().subscribe({
      next: (data) => { this.animals.set(data); this.loading.set(false); },
      error: () => { this.error.set('Erreur de chargement.'); this.loading.set(false); }
    });
  }

  get filtered(): AnimalAdoption[] {
    const q = this.search().toLowerCase();
    const f = this.filter();
    return this.animals().filter(a =>
      (!q || a.nom.toLowerCase().includes(q) || a.espece.toLowerCase().includes(q)) &&
      (f === 'ALL' || a.statut === f)
    );
  }

  markAdopte(animal: AnimalAdoption) {
    if (!confirm(`Marquer "${animal.nom}" comme adopté ?`)) return;
    this.svc.marquerAdopte(animal.id).subscribe({
      next: () => {
        this.animals.update(arr => arr.map(a => a.id === animal.id ? { ...a, statut: 'ADOPTE' as const } : a));
        this.successMsg.set(`${animal.nom} marqué comme adopté.`);
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: () => this.error.set('Erreur lors de la mise à jour.')
    });
  }

  photoUrl(a: AnimalAdoption): string {
    if (!a.photo) return '';
    if (a.photo.startsWith('http')) return a.photo;
    return `http://127.0.0.1:8000${a.photo}`;
  }

  formatDate(d: string) {
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
}
