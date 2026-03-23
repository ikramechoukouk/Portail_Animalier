import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.css']
})
export class AdminLayoutComponent {
  menuItems = [
    { path: '/admin/dashboard', icon: 'fa-home', label: 'Dashboard' },
    { path: '/admin/products', icon: 'fa-box', label: 'Produits' },
    { path: '/admin/categories', icon: 'fa-folder', label: 'Catégories' },
    { path: '/admin/animal-types', icon: 'fa-paw', label: 'Types Animaux' },
    { path: '/admin/orders', icon: 'fa-shopping-cart', label: 'Commandes' },
    { path: '/admin/adoptions', icon: 'fa-heart', label: 'Adoptions' },
    { path: '/admin/clients', icon: 'fa-users', label: 'Clients' },
    { path: '/admin/promotions', icon: 'fa-tags', label: 'Promotions' },
    { path: '/admin/parametres', icon: 'fa-cog', label: 'Paramètres' },
    { path: '/admin/statistiques', icon: 'fa-chart-line', label: 'Statistiques' },
  ];
}
