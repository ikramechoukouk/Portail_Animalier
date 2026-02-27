import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { HomeComponent } from './home/home.component'; // Pointe maintenant vers le dossier home

export const routes: Routes = [
    // Page d'accueil
    { path: '', component: HomeComponent, pathMatch: 'full' },
    // Redirection pour /home vers la racine pour éviter le contenu dupliqué
    { path: 'home', redirectTo: '', pathMatch: 'full' },

    // --- AUTHENTIFICATION ---
    // Vos routes existantes pour la connexion et l'inscription
    { path: 'login', component: Login },
    { path: 'register', component: Register },

    // --- MODULES DE L'APPLICATION (avec Lazy Loading pour la performance) ---

    // 🛒 Module 1 : E-commerce
    {
        path: 'shop',
        loadChildren: () => import('./shop.routes').then(m => m.SHOP_ROUTES),
    },

    // 🐶 Module 2 : Service d'Adaptation
    {
        path: 'services',
        loadChildren: () => import('./services.routes').then(m => m.SERVICES_ROUTES),
    },

    // 🗺️ Module 3 : Carte Interactive
    {
        path: 'map',
        loadChildren: () => import('./map.routes').then(m => m.MAP_ROUTES),
    },

    // 👤 Espace Utilisateur (Profil, Commandes, Réservations)
    {
        path: 'account',
        // canActivate: [authGuard], // Important: à protéger pour que seul un utilisateur connecté y accède
        loadChildren: () => import('./account.routes').then(m => m.ACCOUNT_ROUTES),
    },

    // Redirection pour toutes les routes non trouvées vers la page d'accueil
    { path: '**', redirectTo: '' }
];
