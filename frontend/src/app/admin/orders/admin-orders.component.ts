import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-orders.component.html'
})
export class AdminOrdersComponent {
  orders = [
    { id: 'ORD-001', client: 'Ahmed Ben Ali', total: 150, status: 'En attente', date: '2024-01-15' },
    { id: 'ORD-002', client: 'Sofia Khemiri', total: 280, status: 'Expédiée', date: '2024-01-14' },
    { id: 'ORD-003', client: 'Mohamed Trabelsi', total: 95, status: 'Livrée', date: '2024-01-13' },
    { id: 'ORD-004', client: 'Fatma Bouazizi', total: 420, status: 'En attente', date: '2024-01-12' },
    { id: 'ORD-005', client: 'Ali Mouri', total: 175, status: 'Annulée', date: '2024-01-11' },
  ];
}
