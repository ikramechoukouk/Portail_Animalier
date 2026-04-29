import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterModule],
  templateUrl: './register.html',
  styleUrls: ['./register.css']
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);

  protected isLoading = signal(false);
  protected error = signal('');
  protected success = signal('');

  protected firstName = '';
  protected lastName = '';
  protected username = '';
  protected email = '';
  protected password = '';
  protected confirmPassword = '';
  protected ville = '';
  protected phone = '';
  protected acceptEmails = false;

  onSubmit() {
    this.error.set('');
    this.success.set('');
    this.isLoading.set(true);

    const registerData = {
      username: this.username,
      email: this.email,
      password: this.password,
      password_confirm: this.confirmPassword,
      first_name: this.firstName,
      last_name: this.lastName,
      ville: this.ville,
      phone: this.phone,
      accept_emails: this.acceptEmails,
    };

    this.auth.register(registerData).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        if (res.success) {
          this.success.set(res.message || 'Compte créé avec succès !');
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        } else {
          this.error.set(res.message || 'Erreur inscription');
        }
      },
      error: (err: any) => {
        this.isLoading.set(false);
        console.error('Erreur inscription:', err);
        
        // Parse and display clearer error messages
        if (err.error?.errors) {
          const errors = err.error.errors;
          const errorMessages: string[] = [];
          
          for (const field in errors) {
            if (Array.isArray(errors[field])) {
              errorMessages.push(...errors[field]);
            } else {
              errorMessages.push(errors[field]);
            }
          }
          this.error.set(errorMessages.join(' | '));
        } else if (err.error?.message) {
          this.error.set(err.error.message);
        } else if (err.status === 0) {
          this.error.set('Impossible de se connecter au serveur');
        } else {
          this.error.set('Erreur lors de l\'inscription. Veuillez réessayer.');
        }
      }
    });
  }
}
