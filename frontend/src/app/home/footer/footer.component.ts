import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent {
  socialToast  = signal(false);
  currentYear  = new Date().getFullYear();

  openSocial(event: Event) {
    event.preventDefault();
    this.socialToast.set(true);
    setTimeout(() => this.socialToast.set(false), 3000);
  }
}
