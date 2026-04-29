import { Component } from '@angular/core';
import { NavbarComponent } from './navbar/navbar.component';
import { HeroSectionComponent } from './hero/hero-section.component';
import { ShopSectionComponent } from './shop-section/shop-section';
import { FooterComponent } from './footer/footer.component';
import { NewsletterSectionComponent } from './newsletter-section/newsletter-section';
import { SpecialOffersComponent } from './sections/special-offers/special-offers.component';
import { AdoptAnimalsComponent } from './sections/adopt-animals/adopt-animals.component';
import { BrandsSectionComponent } from './brands-section/brands-section.component';
import { ReviewsSectionComponent } from './sections/reviews-section/reviews-section.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    NavbarComponent,
    HeroSectionComponent,
    ShopSectionComponent,
    SpecialOffersComponent,
    BrandsSectionComponent,
    AdoptAnimalsComponent,
    ReviewsSectionComponent,
    NewsletterSectionComponent,
    FooterComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent {}
