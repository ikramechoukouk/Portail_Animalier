import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { HomeComponent } from './home/home.component';
import { adminGuard } from './core/guards/auth.guard';


export const routes: Routes = [
    // Page d'accueil
    { path: '', component: HomeComponent, pathMatch: 'full' },
    // Redirection pour /home vers la racine pour éviter le contenu dupliqué
    { path: 'home', redirectTo: '', pathMatch: 'full' },

    // --- AUTHENTIFICATION ---
    // Vos routes existantes pour la connexion et l'inscription
    { path: 'login', component: Login },
    { path: 'register', component: Register },
    {
        path: 'shop',
        loadChildren: () => import('./shop.routes').then(m => m.SHOP_ROUTES),
    },
    // Alias pour que /catalogue pointe vers la boutique
    { path: 'catalogue', redirectTo: 'shop', pathMatch: 'full' },

    // 🐶 Module 2 : Service d'Adaptation
    {
        path: 'services',
        loadChildren: () => import('./services.routes').then(m => m.SERVICES_ROUTES),
    },

    

    // 👤 Espace Utilisateur (Profil, Commandes, Réservations)
    {
        path: 'account',
        // canActivate: [authGuard], // Important: à protéger pour que seul un utilisateur connecté y accède
        loadChildren: () => import('./account.routes').then(m => m.ACCOUNT_ROUTES),
    },

{
  path: 'admin',
  canActivate: [adminGuard],
  loadChildren: () => import('./admin/admin.routes')
    .then(m => m.ADMIN_ROUTES),
},

    // Redirection pour toutes les routes non trouvées
    { path: '**', redirectTo: '/catalogue' }
];
