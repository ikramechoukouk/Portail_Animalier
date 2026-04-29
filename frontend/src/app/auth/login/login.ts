import { Component, inject, signal, PLATFORM_ID, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login implements OnInit {
  private auth     = inject(AuthService);
  private router   = inject(Router);
  private route    = inject(ActivatedRoute);
  private platformId = inject(PLATFORM_ID);

  protected isLoading  = signal(false);
  protected error      = signal('');
  protected success    = signal('');
  protected authMsg    = signal('');   // message from ?msg= query param
  private   nextUrl    = '';

  protected username = '';
  protected password = '';

  ngOnInit() {
    const params = this.route.snapshot.queryParamMap;
    const msg  = params.get('msg');
    const next = params.get('next');
    if (msg)  this.authMsg.set(msg);
    if (next) this.nextUrl = next;

    // If already logged in and there's a destination, skip the form and go there
    if (this.auth.isLoggedIn() && next) {
      this.router.navigateByUrl(next);
    }
  }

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
        
        // Check for token in different possible response structures
        const token = res.access || res.tokens?.access;
        const userRole = res.user?.role;
        const username = res.user?.username || res.username || this.username;

        if (token) {
          // Show welcome message with username
          this.success.set(`Bienvenue ${username} !`);
          if (username && isPlatformBrowser(this.platformId)) {
            localStorage.setItem('username', username);
          }
          
          // Debug: log entire response
          console.log('Login response:', JSON.stringify(res));
          console.log('userRole from response:', userRole);
           if (userRole && isPlatformBrowser(this.platformId)) {
    localStorage.setItem('role', userRole);
  }
          // Use userRole from response directly
         const role = (userRole || 'client').toLowerCase();
          
          console.log('Final role for redirect:', role);
          
          // Redirect: honour ?next= param, otherwise role-based
          if (this.nextUrl) {
            this.router.navigateByUrl(this.nextUrl);
          } else if (role === 'vendeur') {
            this.router.navigate(['/admin']);
          } else {
            this.router.navigate(['/account']);
          }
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
