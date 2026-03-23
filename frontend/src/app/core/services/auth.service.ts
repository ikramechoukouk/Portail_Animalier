import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError, throwError, of } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { AuthResponse, LoginPayload, RegisterPayload, User } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = 'http://127.0.0.1:8000/api/users';
  private platformId = inject(PLATFORM_ID);

  // Initialisation à null pour éviter l'erreur SSR
  private _user = signal<User | null>(null);
  private _token = signal<string | null>(null);

  user = this._user.asReadonly();
  token = this._token.asReadonly();
  isLoggedIn = computed(() => !!this._token());
 isVendeur = computed(() =>
  this._user()?.role?.toLowerCase() === 'vendeur'
);

isClient = computed(() =>
  this._user()?.role?.toLowerCase() === 'client'
);

  constructor(private http: HttpClient, private router: Router) {
    // On charge les données du localStorage uniquement dans le navigateur
    if (isPlatformBrowser(this.platformId)) {
      this._token.set(localStorage.getItem('access_token'));
      this._user.set(this.loadUser());
    }
  }

  // Method to get token for interceptor
  getToken(): string | null {
    return this._token();
  }

  private loadUser(): User | null {
    if (isPlatformBrowser(this.platformId)) {
      const u = localStorage.getItem('user');
      return u ? JSON.parse(u) : null;
    }
    return null;
  }

  register(data: RegisterPayload) {
    return this.http.post<AuthResponse>(`${this.API}/register/`, data).pipe(
      tap(res => this.saveSession(res))
    );
  }

  login(data: LoginPayload) {
    return this.http.post<AuthResponse>(`${this.API}/login/`, data).pipe(
      tap(res => this.saveSession(res))
    );
  }

  logout() {
    if (isPlatformBrowser(this.platformId)) {
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        this.http.post(`${this.API}/logout/`, { refresh }).subscribe();
      }
    }
    this.clearSession();
    this.router.navigate(['/']);
  }

  refreshToken() {
    if (!isPlatformBrowser(this.platformId)) return of(null);
    
    const refresh = localStorage.getItem('refresh_token');
    return this.http.post<{ access: string }>(`${this.API}/refresh/`, { refresh }).pipe(
      tap(res => {
        localStorage.setItem('access_token', res.access);
        this._token.set(res.access);
      })
    );
  }

  private saveSession(res: AuthResponse) {
    if (isPlatformBrowser(this.platformId)) {
      // Stocker avec la clé 'access' pour compatibilité avec auth.ts
      localStorage.setItem('access', res.tokens.access);
      localStorage.setItem('access_token', res.tokens.access);
      localStorage.setItem('refresh_token', res.tokens.refresh);
      localStorage.setItem('user', JSON.stringify(res.user));
    }
    this._token.set(res.tokens.access);
    this._user.set(res.user);
  }

  private clearSession() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.clear();
    }
    this._token.set(null);
    this._user.set(null);
  }
}
