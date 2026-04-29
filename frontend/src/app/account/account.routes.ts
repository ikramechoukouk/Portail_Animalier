import { Routes } from '@angular/router';
import { ClientLayoutComponent } from './client-layout/client-layout.component';

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    component: ClientLayoutComponent,
    // canActivate: [AuthGuard], // uncomment when auth guard is ready
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./client-dashboard/client-dashboard.component').then(
            m => m.ClientDashboardComponent
          ),
        title: 'Mon Tableau de Bord — PetWorld'
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./orders/orders.component').then(m => m.OrdersComponent),
        title: 'Mes Commandes — PetWorld'
      },
      {
        path: 'invoices',
        loadComponent: () =>
          import('./invoices/invoices.component').then(m => m.InvoicesComponent),
        title: 'Mes Factures — PetWorld'
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./profile/profile.component').then(m => m.ProfileComponent),
        title: 'Mon Profil — PetWorld'
      },
      {
        path: 'addresses',
        loadComponent: () =>
          import('./addresses/addresses.component').then(m => m.AddressesComponent),
        title: 'Mes Adresses — PetWorld'
      },
      {
        path: 'loyalty',
        loadComponent: () =>
          import('./loyalty/loyalty.component').then(m => m.LoyaltyComponent),
        title: 'Points Fidélité — PetWorld'
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./settings/settings.component').then(m => m.SettingsComponent),
        title: 'Paramètres — PetWorld'
      },
      {
        path: 'my-adoptions',
        loadComponent: () =>
          import('./my-adoptions/my-adoptions.component').then(m => m.MyAdoptionsComponent),
        title: 'Mes Annonces d\'Adoption — PetWorld'
      },
      {
        path: 'favorites',
        loadComponent: () =>
          import('./favorites/favorites.component').then(m => m.FavoritesComponent),
        title: 'Mes Favoris — PetWorld'
      },
      {
        path: 'feedback',
        loadComponent: () =>
          import('./feedback/account-feedback.component').then(m => m.AccountFeedbackComponent),
        title: 'Votre avis — PetWorld'
      },
    ]
  }
];
