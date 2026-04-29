import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  isDarkMode = signal(false);
  isMenuOpen = false;
  user = this.auth.user;

  navItems = [
    { label: 'Accueil',      link: '/'             },
    { label: 'Catalogue',    link: '/shop'          },
    { label: 'Promotions',   link: '/promotions'   },
    { label: 'Adoption',     link: '/shop/adoption' },
    { label: ' Votre avis', link: '/feedback'    }
  ];

  toggleMenu() {
    this.isMenuOpen = !this.isMenuOpen;
  }

  toggleDarkMode() {
    this.isDarkMode.update(mode => !mode);
    document.documentElement.classList.toggle('dark');
    localStorage.setItem('darkMode', this.isDarkMode().toString());
  }

  login() {
    this.router.navigate(['/login']);
  }

  logout() {
    this.auth.logout();
  }
  returnToSite() {
  this.auth.logout(); 
}
  isVendeur(): boolean {
  const role = localStorage.getItem('role') || '';
  return role.toLowerCase() === 'vendeur';
}

  goToAccount() {
    this.router.navigate(['/account']);
  }
}
