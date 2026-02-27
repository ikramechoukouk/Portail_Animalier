import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  protected isLoading = signal(false);
  protected error = signal('');
  protected success = signal('');

  protected username = '';
  protected password = '';

  onSubmit() {
    this.error.set('');
    this.success.set('');
    this.isLoading.set(true);

    // Validate inputs
    if (!this.username || !this.password) {
      this.isLoading.set(false);
      this.error.set('Veuillez remplir tous les champs');
      return;
    }

    const loginData = {
      username: this.username,
      password: this.password
    };

    this.auth.login(loginData).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        if (res.success && res.tokens) {
          // Show welcome message with username
          this.success.set(`Bienvenue ${res.user.username} !`);
          localStorage.setItem('access', res.tokens.access);
          localStorage.setItem('refresh', res.tokens.refresh);
          localStorage.setItem('username', res.user.username);
          // Redirect after showing success message
          setTimeout(() => {
            this.router.navigate(['/']);
          }, 1500);
        } else {
          this.error.set(res.message || 'Identifiants invalides');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        console.error('Erreur login détaillée:', err);
        // Show clearer error message
        if (err.status === 401) {
          this.error.set('Nom d\'utilisateur ou mot de passe incorrect');
        } else if (err.error?.message) {
          this.error.set(err.error.message);
        } else {
          this.error.set('Erreur de connexion. Veuillez réessayer.');
        }
      }
    });
  }
}
