import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {

  isMenuOpen = false;

  navItems = [
    { label: 'Boutique', link: '#' },
    { label: 'Adaptation', link: '#' },
    { label: 'Carte', link: '#' },
    { label: 'Communauté', link: '#' }
  ];

  toggleMenu() {
    this.isMenuOpen = !this.isMenuOpen;
  }
}