import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-newsletter-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './newsletter-section.html',
  styleUrl: './newsletter-section.css'
})
export class NewsletterSectionComponent {

  email: string = '';

  subscribe() {
    console.log('Email envoyé:', this.email);
    this.email = '';
  }
}