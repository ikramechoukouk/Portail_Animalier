import { Component, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.css']
})
export class AdminLayoutComponent implements OnInit {
  private auth = inject(AuthService);
  private platformId = inject(PLATFORM_ID);

  adminName = 'Administrateur';

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.adminName = localStorage.getItem('username') || 'Administrateur';
    }
  }

  menuItems = [
    { path: '/admin/dashboard',    icon: 'fa-house',       label: 'Dashboard'      },
    { path: '/admin/products',     icon: 'fa-box',         label: 'Produits'       },
     { path: '/admin/promotions',   icon: 'fa-tags',        label: 'Promotions'     },
    { path: '/admin/categories',   icon: 'fa-folder',      label: 'Catégories'     },
    { path: '/admin/animal-types', icon: 'fa-paw',         label: 'Types Animaux'  },
    { path: '/admin/orders',       icon: 'fa-cart-shopping', label: 'Commandes'    },
  
    { path: '/admin/clients',      icon: 'fa-users',       label: 'Clients'        },
   
    { path: '/admin/parametres',   icon: 'fa-gear',        label: 'Paramètres'     },
    
  ];

  logout() {
    this.auth.logout();
  }
}