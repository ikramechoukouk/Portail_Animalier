import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';

export const routes: Routes = [
    // Page de connexion
    { path: 'login', component: Login },
    
    // Page d'inscription
    { path: 'register', component: Register },
    
    // Redirection par défaut : si l'URL est vide, on va vers login
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    
    // Optionnel : redirection si la route n'existe pas
    { path: '**', redirectTo: 'login' }
];