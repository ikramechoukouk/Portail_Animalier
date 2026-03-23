import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard-container">
      <div class="dashboard-header">
        <h1>Bienvenue, {{ userName }}!</h1>
        <p class="subtitle">Votre espace client</p>
      </div>

      <div class="dashboard-cards">
        <div class="card" routerLink="/account/profile">
          <div class="card-icon">👤</div>
          <h3>Mon Profil</h3>
          <p>Gérer mes informations personnelles</p>
        </div>

        <div class="card" routerLink="/account/orders">
          <div class="card-icon">📦</div>
          <h3>Mes Commandes</h3>
          <p>Suivre mes commandes</p>
        </div>

        <div class="card" routerLink="/account/bookings">
          <div class="card-icon">📅</div>
          <h3>Mes Réservations</h3>
          <p>Gérer mes reservations de services</p>
        </div>

        <div class="card" routerLink="/shop">
          <div class="card-icon">🛒</div>
          <h3>Boutique</h3>
          <p>Continuer mes achats</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 2rem;
    }
    .dashboard-header {
      text-align: center;
      margin-bottom: 2rem;
    }
    .dashboard-header h1 {
      color: #2c3e50;
      font-size: 2rem;
      margin-bottom: 0.5rem;
    }
    .subtitle {
      color: #7f8c8d;
      font-size: 1.1rem;
    }
    .dashboard-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
    }
    .card {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s ease;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      text-decoration: none;
      color: inherit;
    }
    .card:hover {
      transform: translateY(-5px);
      box-shadow: 0 8px 20px rgba(0,0,0,0.15);
    }
    .card-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }
    .card h3 {
      color: #2c3e50;
      margin-bottom: 0.5rem;
    }
    .card p {
      color: #7f8c8d;
      font-size: 0.9rem;
    }
  `]
})
export class ClientDashboardComponent {
  private authService = inject(AuthService);
  
  get userName(): string {
    const user = this.authService.user();
    return user?.username || 'Client';
  }
}
