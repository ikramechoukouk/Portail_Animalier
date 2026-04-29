import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError, throwError, of } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { AuthResponse, LoginPayload, RegisterPayload, User } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
private readonly API = 'http://localhost:8000/api/users';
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
    if (isPlatformBrowser(this.platformId)) {
      const token    = localStorage.getItem('access_token');
      const username = localStorage.getItem('username');

      // Clear if: no token, token expired, OR token present without username
      // (username missing = old incomplete logout that left a stale token behind)
      const sessionBroken = !token || this.isTokenExpired(token) || !username;
      if (sessionBroken) {
        localStorage.clear();
      } else {
        this._token.set(token);
        this._user.set(this.loadUser());
      }
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp <= Date.now() / 1000;
    } catch {
      return true;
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
      localStorage.setItem('access', res.tokens.access);
      localStorage.setItem('access_token', res.tokens.access);
      localStorage.setItem('refresh_token', res.tokens.refresh);
      localStorage.setItem('user', JSON.stringify(res.user));
      localStorage.setItem('username', res.user.username ?? '');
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
