import { Component, signal, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="settings-page">
      <div class="page-header">
        <h1>Paramètres</h1>
        <p>Gérez votre compte et vos préférences</p>
      </div>

      <div class="settings-section">
        <h3><i class="fas fa-user-circle"></i> Mon compte</h3>
        <div class="setting-row">
          <div class="setting-info">
            <div class="setting-label">Nom d'utilisateur</div>
            <div class="setting-value">{{ username() }}</div>
          </div>
        </div>
        <div class="setting-row">
          <div class="setting-info">
            <div class="setting-label">Rôle</div>
            <div class="setting-value">Client</div>
          </div>
        </div>
      </div>

      <div class="settings-section danger-zone">
        <h3><i class="fas fa-right-from-bracket"></i> Session</h3>
        <div class="setting-row">
          <div class="setting-info">
            <div class="setting-label">Déconnexion</div>
            <div class="setting-sub">Quitter votre espace client</div>
          </div>
          <button class="btn-danger" (click)="logout()">Se déconnecter</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      --blue: #1A56DB; --blue-dim: rgba(26,86,219,.07); --blue-bdr: rgba(26,86,219,.18);
      --red: #DC2626; --red-dim: rgba(220,38,38,.06); --red-bdr: rgba(220,38,38,.2);
      --bg: #F8F9FC; --card: #FFFFFF; --line: rgba(15,20,40,.07);
      --t1: #0D0F1A; --t2: #5A5E78; --t3: #9FA3BC;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .settings-page { max-width: 700px; padding: 32px 40px; }
    .page-header { margin-bottom: 28px; }
    .page-header h1 {
      font-family: 'Playfair Display', serif;
      font-size: 26px; font-weight: 500; margin: 0 0 4px; color: var(--t1);
    }
    .page-header p { color: var(--t3); font-size: 13px; margin: 0; }

    .settings-section {
      background: var(--card); border: 1px solid var(--line);
      border-radius: 16px; padding: 22px 24px; margin-bottom: 18px;
    }
    .settings-section h3 {
      font-size: 13px; font-weight: 700; color: var(--t2);
      text-transform: uppercase; letter-spacing: .1em;
      margin: 0 0 16px; display: flex; align-items: center; gap: 8px;
    }
    .settings-section h3 i { color: var(--blue); }
    .danger-zone h3 i { color: var(--red); }

    .setting-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 0; border-bottom: 1px solid var(--line);
    }
    .setting-row:last-child { border-bottom: none; padding-bottom: 0; }
    .setting-label { font-size: 14px; font-weight: 600; color: var(--t1); }
    .setting-value { font-size: 13px; color: var(--t3); margin-top: 2px; }
    .setting-sub   { font-size: 13px; color: var(--t3); margin-top: 2px; }

    .btn-danger {
      padding: 9px 20px; background: var(--red-dim);
      border: 1px solid var(--red-bdr); color: var(--red);
      border-radius: 50px; font-size: 13.5px; font-weight: 600;
      cursor: pointer; font-family: inherit; transition: all .2s;
    }
    .btn-danger:hover { background: var(--red); color: #fff; }
  `]
})
export class SettingsComponent {
  private auth       = inject(AuthService);
  private router     = inject(Router);
  private platformId = inject(PLATFORM_ID);

  username = signal('Client');

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const user = this.auth.user();
      if (user?.username) this.username.set(user.username);
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
