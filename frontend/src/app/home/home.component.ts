import { Component } from '@angular/core';
import { NavbarComponent } from './navbar/navbar.component';
import { HeroSectionComponent } from './hero/hero-section.component';
import { ShopSectionComponent } from './shop-section/shop-section';
import { FooterComponent } from './footer/footer.component';
import { NewsletterSectionComponent } from './newsletter-section/newsletter-section';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    NavbarComponent,
    HeroSectionComponent,
    ShopSectionComponent,
    FooterComponent,
    NewsletterSectionComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent {}
