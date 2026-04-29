import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CommandeService, CommandeAdmin } from '../../core/services/commande.service';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.css'
})
export class AdminOrdersComponent implements OnInit {
  private svc = inject(CommandeService);

  orders       = signal<CommandeAdmin[]>([]);
  loading      = signal(true);
  error        = signal('');
  searchQuery  = signal('');
  statusFilter = signal<string>('ALL');

  // Suivi des mises à jour en cours par commande
  updatingId  = signal<number | null>(null);
  successId   = signal<number | null>(null);

  readonly STATUTS = [
    { value: 'EN_ATTENTE',        label: 'En attente',        icon: 'fa-clock'         },
    { value: 'PAIEMENT_CONFIRME', label: 'Paiement confirmé', icon: 'fa-credit-card'   },
    { value: 'EN_PREPARATION',    label: 'En préparation',    icon: 'fa-box-open'      },
    { value: 'EXPEDIEE',          label: 'Expédiée',          icon: 'fa-truck'         },
    { value: 'LIVREE',            label: 'Livrée',            icon: 'fa-circle-check'  },
    { value: 'ANNULEE',           label: 'Annulée',           icon: 'fa-circle-xmark'  },
  ];

  // Sélection locale par commande
  selectedStatut: Record<number, string> = {};

  ngOnInit() {
    this.svc.getToutesCommandes().subscribe({
      next: (data) => {
        this.orders.set(data);
        data.forEach(o => this.selectedStatut[o.id] = o.statut);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les commandes.');
        this.loading.set(false);
      }
    });
  }

  filteredOrders() {
    const q  = this.searchQuery().toLowerCase();
    const sf = this.statusFilter();
    return this.orders().filter(o => {
      const matchStatus = sf === 'ALL' || o.statut === sf;
      const matchSearch = !q || o.client_nom.toLowerCase().includes(q) || String(o.id).includes(q);
      return matchStatus && matchSearch;
    });
  }

  setStatusFilter(value: string) {
    this.statusFilter.set(value);
  }

  countByStatut(statut: string) {
    return this.orders().filter(o => o.statut === statut).length;
  }

  whatsappUrl(order: CommandeAdmin) {
    const cleaned = order.numero_telephone.replace(/[^0-9]/g, '');
    const total   = parseFloat(String(order.total_ht)).toFixed(2);
    const msg = encodeURIComponent(
      `Bonjour ${order.client_nom},\n\n` +
      `Nous avons remarqué que votre commande *#${order.id}* (${total} DT) est toujours en attente de paiement.\n\n` +
      `Pourriez-vous finaliser votre paiement afin que nous puissions traiter votre commande dans les meilleurs délais ?\n\n` +
      `Merci et à bientôt ! 🐾 Portail Animalier`
    );
    return `https://wa.me/${cleaned}?text=${msg}`;
  }

  updateStatut(order: CommandeAdmin) {
    const newStatut = this.selectedStatut[order.id];
    if (!newStatut || newStatut === order.statut) return;

    this.updatingId.set(order.id);
    this.svc.updateStatutCommande(order.id, newStatut).subscribe({
      next: () => {
        // Mettre à jour localement
        this.orders.update(list =>
          list.map(o => o.id === order.id ? { ...o, statut: newStatut } : o)
        );
        this.updatingId.set(null);
        this.successId.set(order.id);
        setTimeout(() => this.successId.set(null), 2500);
      },
      error: () => {
        this.updatingId.set(null);
        // Remettre l'ancienne valeur
        this.selectedStatut[order.id] = order.statut;
      }
    });
  }

  statutInfo(value: string) {
    return this.STATUTS.find(s => s.value === value) ?? { value, label: value, icon: '•' };
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  onSearch(e: Event) {
    this.searchQuery.set((e.target as HTMLInputElement).value);
  }
}
