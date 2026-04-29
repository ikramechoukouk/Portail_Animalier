// profile.component.ts — LIGHT THEME
import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="profile-page">
      <div class="page-header">
        <h1>Mon Profil</h1>
        <p>Gérez vos informations personnelles</p>
      </div>

      <div class="profile-layout">
        <div class="avatar-panel">
          <div class="avatar-wrap">
            <div class="big-avatar">{{ initials() }}</div>
            <button class="change-avatar"><i class="fas fa-camera"></i> Changer</button>
          </div>
          <h2 class="profile-name">{{ form.firstName }} {{ form.lastName }}</h2>
          <p class="profile-email">{{ form.email }}</p>
          <div class="member-since">Membre depuis Mars 2024</div>
          <div class="loyalty-mini">
          
            <span>1 240 pts — <strong>Gold</strong></span>
          </div>
        </div>

        <div class="form-panel">
          <div class="form-section">
            <h3>Informations personnelles</h3>
            <div class="form-row">
              <div class="form-group">
                <label>Prénom</label>
                <input [(ngModel)]="form.firstName" type="text" [disabled]="!editing()" />
              </div>
              <div class="form-group">
                <label>Nom</label>
                <input [(ngModel)]="form.lastName" type="text" [disabled]="!editing()" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Email</label>
                <input [(ngModel)]="form.email" type="email" [disabled]="!editing()" />
              </div>
              <div class="form-group">
                <label>Téléphone</label>
                <input [(ngModel)]="form.phone" type="tel" [disabled]="!editing()" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Date de naissance</label>
                <input [(ngModel)]="form.birthdate" type="date" [disabled]="!editing()" />
              </div>
              <div class="form-group">
                <label>Ville</label>
                <input [(ngModel)]="form.city" type="text" [disabled]="!editing()" />
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Préférences</h3>
            <div class="pref-list">
              <label class="pref-toggle" *ngFor="let p of prefs">
                <div class="pref-info">
                  <span class="pref-icon">{{ p.icon }}</span>
                  <div>
                    <div class="pref-label">{{ p.label }}</div>
                    <div class="pref-sub">{{ p.sub }}</div>
                  </div>
                </div>
                <div class="toggle" [class.on]="p.enabled" (click)="p.enabled = !p.enabled">
                  <div class="toggle-thumb"></div>
                </div>
              </label>
            </div>
          </div>

          <div class="form-actions">
            <button class="btn-secondary" *ngIf="editing()" (click)="editing.set(false)">Annuler</button>
            <button class="btn-primary" (click)="editing() ? saveProfile() : editing.set(true)">
              <i class="fas" [class.fa-save]="editing()" [class.fa-pen]="!editing()"></i>
              {{ editing() ? 'Sauvegarder' : 'Modifier' }}
            </button>
          </div>
        </div>
      </div>

      <div class="password-section">
        <h3><i class="fas fa-shield-halved"></i> Sécurité du compte</h3>
        <div class="security-items">
          <div class="sec-item">
            <div class="sec-icon"></div>
            <div class="sec-info">
              <div class="sec-label">Mot de passe</div>
              <div class="sec-sub">Dernière modification : il y a 3 mois</div>
            </div>
            <button class="sec-btn">Modifier</button>
          </div>
          <div class="sec-item">
            <div class="sec-icon"></div>
            <div class="sec-info">
              <div class="sec-label">Authentification à deux facteurs</div>
              <div class="sec-sub">Activée sur votre téléphone</div>
            </div>
            <button class="sec-btn">Gérer</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

    :host {
      --blue:     #1A56DB;
      --blue-dim: rgba(26,86,219,.07);
      --blue-bdr: rgba(26,86,219,.18);
      --bg:   #F8F9FC; --card: #FFFFFF; --card2: #F2F4F9;
      --line: rgba(15,20,40,.07);
      --t1: #0D0F1A; --t2: #5A5E78; --t3: #9FA3BC;
      font-family: 'Plus Jakarta Sans', sans-serif; color: var(--t1);
    }

    .profile-page { max-width: 900px; padding: 32px 40px; }
    .page-header { margin-bottom: 28px; }
    .page-header h1 {
      font-family: 'Playfair Display', serif;
      font-size: 26px; font-weight: 500; margin: 0 0 4px; color: var(--t1);
    }
    .page-header p { color: var(--t3); font-size: 13px; margin: 0; }

    .profile-layout { display: grid; grid-template-columns: 220px 1fr; gap: 20px; margin-bottom: 20px; }

    .avatar-panel {
      background: var(--card); border: 1px solid var(--line);
      border-radius: 16px; padding: 28px 20px;
      display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px;
      box-shadow: 0 1px 4px rgba(0,0,0,.04);
    }
    .avatar-wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; }

    .big-avatar {
      width: 88px; height: 88px; border-radius: 50%;
      background: linear-gradient(135deg, var(--blue), #6366F1);
      display: flex; align-items: center; justify-content: center;
      font-size: 30px; font-weight: 700; color: #fff;
      border: 3px solid var(--blue); font-family: 'Playfair Display', serif;
    }

    .change-avatar {
      background: var(--card2); border: 1px solid var(--line);
      color: var(--t2); padding: 6px 14px; border-radius: 8px;
      font-size: 12px; cursor: pointer; font-family: inherit; font-weight: 500;
      transition: all .2s; display: flex; align-items: center; gap: 5px;
    }
    .change-avatar:hover { border-color: var(--blue-bdr); color: var(--blue); }

    .profile-name { font-family: 'Playfair Display', serif; font-size: 17px; font-weight: 500; margin: 0; }
    .profile-email { font-size: 12.5px; color: var(--t3); margin: 0; }
    .member-since  { font-size: 11.5px; color: var(--t3); }

    .loyalty-mini {
      display: flex; align-items: center; gap: 7px;
      background: var(--blue-dim); border: 1px solid var(--blue-bdr);
      border-radius: 20px; padding: 5px 14px; font-size: 13px; color: var(--t1);
    }

    .form-panel {
      background: var(--card); border: 1px solid var(--line);
      border-radius: 16px; padding: 26px;
      box-shadow: 0 1px 4px rgba(0,0,0,.04);
    }
    .form-section { margin-bottom: 26px; }
    .form-section h3 {
      font-size: 10.5px; font-weight: 700; color: var(--t3);
      text-transform: uppercase; letter-spacing: .12em; margin: 0 0 16px;
    }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 12px; color: var(--t2); font-weight: 600; }
    .form-group input {
      background: var(--bg); border: 1px solid var(--line);
      border-radius: 9px; padding: 9px 13px;
      color: var(--t1); font-size: 13.5px; outline: none;
      transition: border-color .2s, box-shadow .2s; font-family: inherit;
    }
    .form-group input:focus {
      border-color: var(--blue-bdr);
      box-shadow: 0 0 0 3px var(--blue-dim);
    }
    .form-group input:disabled { opacity: .55; cursor: not-allowed; background: var(--card2); }

    .pref-list { display: flex; flex-direction: column; gap: 8px; }
    .pref-toggle {
      display: flex; align-items: center; justify-content: space-between;
      padding: 13px 16px; background: var(--bg); border: 1px solid var(--line);
      border-radius: 11px; cursor: pointer; transition: border-color .2s;
    }
    .pref-toggle:hover { border-color: var(--blue-bdr); }
    .pref-info { display: flex; align-items: center; gap: 12px; }
    .pref-icon { font-size: 19px; }
    .pref-label { font-size: 13.5px; font-weight: 600; color: var(--t1); }
    .pref-sub   { font-size: 11.5px; color: var(--t3); }

    .toggle {
      width: 42px; height: 24px; border-radius: 12px;
      background: var(--card2); border: 1px solid var(--line);
      position: relative; cursor: pointer; transition: background .3s, border-color .3s; flex-shrink: 0;
    }
    .toggle.on { background: var(--blue); border-color: var(--blue); }
    .toggle-thumb {
      width: 18px; height: 18px; border-radius: 50%; background: #fff;
      position: absolute; top: 2px; left: 2px;
      transition: left .25s; box-shadow: 0 1px 4px rgba(0,0,0,.15);
    }
    .toggle.on .toggle-thumb { left: 21px; }

    .form-actions { display: flex; justify-content: flex-end; gap: 10px; }
    .btn-primary {
      background: var(--blue); color: #fff; border: none;
      padding: 10px 24px; border-radius: 50px; font-weight: 600; font-size: 14px;
      cursor: pointer; font-family: inherit; display: flex; align-items: center; gap: 7px;
      transition: background .2s, transform .2s;
    }
    .btn-primary:hover { background: #1648C6; transform: translateY(-1px); }
    .btn-secondary {
      background: transparent; border: 1px solid var(--line);
      color: var(--t2); padding: 10px 20px; border-radius: 50px;
      font-size: 14px; cursor: pointer; font-family: inherit; font-weight: 500;
      transition: all .2s;
    }
    .btn-secondary:hover { border-color: var(--t2); color: var(--t1); }

    .password-section {
      background: var(--card); border: 1px solid var(--line);
      border-radius: 16px; padding: 26px;
      box-shadow: 0 1px 4px rgba(0,0,0,.04);
    }
    .password-section h3 {
      font-size: 15px; font-weight: 600; margin: 0 0 18px;
      display: flex; align-items: center; gap: 9px; color: var(--t1);
    }
    .password-section h3 i { color: var(--blue); }
    .security-items { display: flex; flex-direction: column; gap: 10px; }
    .sec-item {
      display: flex; align-items: center; gap: 14px;
      padding: 14px 16px; background: var(--bg); border: 1px solid var(--line);
      border-radius: 11px; transition: border-color .2s;
    }
    .sec-item:hover { border-color: var(--blue-bdr); }
    .sec-icon { font-size: 22px; }
    .sec-info { flex: 1; }
    .sec-label { font-weight: 600; font-size: 13.5px; color: var(--t1); }
    .sec-sub   { font-size: 12px; color: var(--t3); }
    .sec-btn {
      background: var(--card2); border: 1px solid var(--line);
      color: var(--t2); padding: 7px 16px;
      border-radius: 8px; font-size: 13px; cursor: pointer; font-family: inherit; font-weight: 500;
      transition: all .2s;
    }
    .sec-btn:hover { border-color: var(--blue-bdr); color: var(--blue); background: var(--blue-dim); }

    @media (max-width: 700px) {
      .profile-layout { grid-template-columns: 1fr; }
      .form-row { grid-template-columns: 1fr; }
      .profile-page { padding: 20px 16px; }
    }
  `]
})
export class ProfileComponent {
  editing = signal(false);

  form = {
    firstName: 'Ahmed', lastName: 'Benali',
    email: 'ahmed.benali@email.com', phone: '+216 25 123 456',
    birthdate: '1990-06-15', city: 'Sfax'
  };

  prefs = [
    { icon: '', label: 'Emails promotionnels',  sub: 'Recevoir les offres et nouveautés', enabled: true  },
    { icon: '', label: 'Notifications SMS',      sub: 'Alertes commandes et livraisons',  enabled: true  },
    { icon: '', label: 'Notifications push',     sub: "Sur l'application mobile",         enabled: false },
    { icon: '', label: 'Rappels rendez-vous',    sub: '24h avant chaque rendez-vous',     enabled: true  },
  ];

  initials() { return `${this.form.firstName[0]}${this.form.lastName[0]}`; }
  saveProfile() { this.editing.set(false); }
}
