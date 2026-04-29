import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-addresses',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="addresses-page">
      <div class="page-header">
        <h1>Mes Adresses</h1>
        <p>Gérez vos adresses de livraison</p>
      </div>

      <div class="empty-addresses">
        <div class="empty-icon">
          <i class="fas fa-location-dot"></i>
        </div>
        <h3>Aucune adresse enregistrée</h3>
        <p>Ajoutez une adresse de livraison lors de votre prochaine commande.</p>
        <a routerLink="/shop" class="btn-shop">
          <i class="fas fa-store"></i> Explorer la boutique
        </a>
      </div>
    </div>
  `,
  styles: [`
    :host {
      --blue: #1A56DB; --blue-dim: rgba(26,86,219,.07); --blue-bdr: rgba(26,86,219,.18);
      --bg: #F8F9FC; --card: #FFFFFF; --line: rgba(15,20,40,.07);
      --t1: #0D0F1A; --t2: #5A5E78; --t3: #9FA3BC;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .addresses-page { max-width: 700px; padding: 32px 40px; }
    .page-header { margin-bottom: 32px; }
    .page-header h1 {
      font-family: 'Playfair Display', serif;
      font-size: 26px; font-weight: 500; margin: 0 0 4px; color: var(--t1);
    }
    .page-header p { color: var(--t3); font-size: 13px; margin: 0; }

    .empty-addresses {
      display: flex; flex-direction: column; align-items: center;
      text-align: center; padding: 60px 40px;
      background: var(--card); border: 1px solid var(--line);
      border-radius: 20px; gap: 14px;
    }
    .empty-icon {
      width: 72px; height: 72px; border-radius: 50%;
      background: var(--blue-dim); border: 1px solid var(--blue-bdr);
      display: flex; align-items: center; justify-content: center;
      font-size: 28px; color: var(--blue);
    }
    .empty-addresses h3 { font-size: 18px; font-weight: 700; color: var(--t1); margin: 0; }
    .empty-addresses p  { font-size: 14px; color: var(--t3); margin: 0; }
    .btn-shop {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 11px 24px; background: var(--blue); color: #fff;
      border-radius: 50px; font-size: 14px; font-weight: 600;
      text-decoration: none; transition: background .2s;
    }
    .btn-shop:hover { background: #1648C6; }
  `]
})
export class AddressesComponent {}
