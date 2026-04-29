import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AdoptionService } from '../../core/services/adoption.service';
import { AuthService } from '../../core/services/auth.service';
import { AnimalAdoption } from '../../core/models';

@Component({
  selector: 'app-my-adoptions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './my-adoptions.component.html',
  styleUrl: './my-adoptions.component.css'
})
export class MyAdoptionsComponent implements OnInit {
  private svc    = inject(AdoptionService);
  private auth   = inject(AuthService);
  private router = inject(Router);

  notLoggedIn = signal(false);

  animals    = signal<AnimalAdoption[]>([]);
  loading    = signal(true);
  showForm   = signal(false);
  submitting = signal(false);
  successMsg = signal('');
  errorMsg   = signal('');

  form = {
    nom: '',
    espece: '',
    description: '',
    telephone: '',
    photo: null as File | null
  };

  ngOnInit() {
    if (!this.auth.isLoggedIn()) {
      this.notLoggedIn.set(true);
      return;
    }
    this.load();
  }

  toggleForm() { this.showForm.update(v => !v); }

  load() {
    this.loading.set(true);
    this.svc.getMesAnimaux().subscribe({
      next: (data) => { this.animals.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.form.photo = input.files[0];
  }

  submit() {
    if (!this.form.nom || !this.form.espece || !this.form.telephone) {
      this.errorMsg.set('Nom, espèce et téléphone sont requis.');
      return;
    }
    this.submitting.set(true);
    this.errorMsg.set('');
    const fd = new FormData();
    fd.append('nom', this.form.nom);
    fd.append('espece', this.form.espece);
    fd.append('description', this.form.description);
    fd.append('telephone', this.form.telephone);
    if (this.form.photo) fd.append('photo', this.form.photo);

    this.svc.createAnnonce(fd).subscribe({
      next: (a) => {
        this.animals.update(arr => [a, ...arr]);
        this.successMsg.set('Annonce publiée avec succès !');
        this.showForm.set(false);
        this.form = { nom: '', espece: '', description: '', telephone: '', photo: null };
        this.submitting.set(false);
        setTimeout(() => this.successMsg.set(''), 4000);
      },
      error: () => {
        this.errorMsg.set('Erreur lors de la publication.');
        this.submitting.set(false);
      }
    });
  }

  markAdopte(animal: AnimalAdoption) {
    if (!confirm(`Marquer "${animal.nom}" comme adopté ?`)) return;
    this.svc.marquerAdopte(animal.id).subscribe({
      next: () => {
        this.animals.update(arr => arr.map(a => a.id === animal.id ? { ...a, statut: 'ADOPTE' as const } : a));
        this.successMsg.set(`${animal.nom} est maintenant marqué comme adopté.`);
        setTimeout(() => this.successMsg.set(''), 4000);
      }
    });
  }

  photoUrl(a: AnimalAdoption): string {
    if (!a.photo) return '';
    if (a.photo.startsWith('http')) return a.photo;
    return `http://127.0.0.1:8000${a.photo}`;
  }

  formatDate(d: string) {
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }
}
