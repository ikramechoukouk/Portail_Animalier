import { Component, OnInit, inject, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AvisService } from '../core/services/avis.service';
import { AuthService } from '../core/services/auth.service';
import { NavbarComponent } from '../home/navbar/navbar.component';
import { FooterComponent } from '../home/footer/footer.component';

@Component({
  selector: 'app-feedback',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, FooterComponent],
  templateUrl: './feedback.component.html',
  styleUrl: './feedback.component.css'
})
export class FeedbackComponent implements OnInit {
  private svc        = inject(AvisService);
  private auth       = inject(AuthService);
  private router     = inject(Router);
  private platformId = inject(PLATFORM_ID);

  isLoggedIn = this.auth.isLoggedIn;

  form = {
    nom:         '',
    email:       '',
    note:        0,
    commentaire: '',
    suggestion:  ''
  };

  hoveredStar = signal(0);
  loading     = signal(false);
  success     = signal(false);
  error       = signal<string | null>(null);

  ngOnInit() {
    if (!this.isLoggedIn()) return;
    if (isPlatformBrowser(this.platformId)) {
      this.form.nom   = localStorage.getItem('username') || '';
      this.form.email = localStorage.getItem('email')    || '';
    }
  }

  goToLogin() {
    this.router.navigate(['/login'], { queryParams: { next: '/feedback' } });
  }

  setNote(n: number) { this.form.note = n; }

  starClass(i: number): string {
    const active = this.hoveredStar() > 0 ? this.hoveredStar() : this.form.note;
    return i <= active ? 'filled' : '';
  }

  starLabel(n: number): string {
    return ['', 'Mauvais', 'Passable', 'Bien', 'Très bien', 'Excellent'][n] || '';
  }

  submit() {
    if (!this.form.nom.trim() || !this.form.note || !this.form.commentaire.trim()) {
      this.error.set('Veuillez remplir les champs obligatoires (nom, note, commentaire).');
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    this.svc.submit(this.form).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set(true);
        this.form = { nom: '', email: '', note: 0, commentaire: '', suggestion: '' };
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err?.error?.commentaire?.[0] || err?.error?.nom?.[0] || 'Une erreur est survenue.';
        this.error.set(msg);
      }
    });
  }
}
