import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

interface Brand {
  name: string;
  logo: string;
  link: string;
}

@Component({
  selector: 'app-brands-section',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './brands-section.component.html',
  styleUrls: ['./brands-section.component.css']
})
export class BrandsSectionComponent {
  brands: Brand[] = [
    { name: 'Inaba', logo: 'assets/inaba.jpg', link: '/shop/brands/inaba' },
    { name: 'Nulo', logo: 'assets/nulo.jpg', link: '/shop/brands/nulo' },
    { name: 'Odourlock', logo: 'assets/odourclock.jpg', link: '/shop/brands/odourclock' },
    { name: 'Primal', logo: 'assets/primal.png', link: '/shop/brands/primal' },
    { name: 'Royal Canin', logo: 'assets/royal.jpg', link: '/shop/brands/royal' },
    { name: 'Stella & Chewy', logo: 'assets/stella.jpg', link: '/shop/brands/stella' },
  ];
}
