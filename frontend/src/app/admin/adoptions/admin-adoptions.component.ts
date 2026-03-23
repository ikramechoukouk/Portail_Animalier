import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-adoptions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-adoptions.component.html'
})
export class AdminAdoptionsComponent {
  adoptions = [
    { id: 'AD-001', animal: 'Max (Chien)', client: 'Sami Mejri', status: 'En attente', date: '2024-01-15' },
    { id: 'AD-002', animal: 'Luna (Chat)', client: 'Leila Hamdi', status: 'Approuvée', date: '2024-01-14' },
    { id: 'AD-003', animal: 'Rocky (Chien)', client: 'Hichem Bouazzi', status: 'Rejetée', date: '2024-01-13' },
    { id: 'AD-004', animal: 'Milo (Chat)', client: 'Nadia Louati', status: 'En attente', date: '2024-01-12' },
  ];
}
