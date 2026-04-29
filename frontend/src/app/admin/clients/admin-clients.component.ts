import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Client {
  id: number;
  username: string;
  email: string;
  phone: string;
  ville: string;
  date_joined: string;
  nb_commandes: number;
  total_depenses: number;
  derniere_commande: string | null;
}

interface ClientDetail extends Client {
  commandes: {
    id: number;
    date: string;
    statut: string;
    total_ht: number;
    nb_produits: number;
    produits: string[];
  }[];
}

const API = 'http://127.0.0.1:8000/api/users/admin/clients';
const STATUT_LABELS: Record<string, string> = {
  EN_ATTENTE:        'En attente',
  PAIEMENT_CONFIRME: 'Payé',
  EN_PREPARATION:    'En préparation',
  EXPEDIEE:          'Expédiée',
  LIVREE:            'Livrée',
  ANNULEE:           'Annulée',
};
const STATUT_COLORS: Record<string, string> = {
  EN_ATTENTE:        '#d97706',
  PAIEMENT_CONFIRME: '#2563eb',
  EN_PREPARATION:    '#7c3aed',
  EXPEDIEE:          '#0891b2',
  LIVREE:            '#16a34a',
  ANNULEE:           '#dc2626',
};

@Component({
  selector: 'app-admin-clients',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-clients.component.html',
  styleUrls: ['./admin-clients.component.css'],
})
export class AdminClientsComponent implements OnInit {
  private http = inject(HttpClient);

  clients     = signal<Client[]>([]);
  loading     = signal(true);
  search      = signal('');
  selected    = signal<ClientDetail | null>(null);
  loadingDetail = signal(false);

  filtered = computed(() => {
    const q = this.search().toLowerCase();
    return this.clients().filter(c =>
      !q ||
      c.username.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(q)
    );
  });

  // Global stats
  totalClients  = computed(() => this.clients().length);
  totalRevenue  = computed(() =>
    this.clients().reduce((s, c) => s + c.total_depenses, 0)
  );
  avgBasket     = computed(() => {
    const paid = this.clients().filter(c => c.nb_commandes > 0);
    if (!paid.length) return 0;
    const total = paid.reduce((s, c) => s + c.total_depenses, 0);
    const cmds  = paid.reduce((s, c) => s + c.nb_commandes,  0);
    return cmds ? total / cmds : 0;
  });

  ngOnInit() {
    this.loadClients();
  }

  private headers() {
    const token = localStorage.getItem('access_token') || '';
    return { Authorization: `Bearer ${token}` };
  }

  loadClients() {
    this.loading.set(true);
    this.http.get<Client[]>(`${API}/`, { headers: this.headers() }).subscribe({
      next:  c => { this.clients.set(c); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  selectClient(c: Client) {
    if (this.selected()?.id === c.id) return;
    this.loadingDetail.set(true);
    this.selected.set(null);
    this.http.get<ClientDetail>(`${API}/${c.id}/`, { headers: this.headers() }).subscribe({
      next:  d => { this.selected.set(d); this.loadingDetail.set(false); },
      error: () => this.loadingDetail.set(false),
    });
  }

  closeDetail() { this.selected.set(null); }

  rankIcon(index: number): string {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
  }

  rankClass(index: number): string {
    if (index === 0) return 'rank-gold';
    if (index === 1) return 'rank-silver';
    if (index === 2) return 'rank-bronze';
    return 'rank-normal';
  }

  statutLabel(s: string)  { return STATUT_LABELS[s]  ?? s; }
  statutColor(s: string)  { return STATUT_COLORS[s]  ?? '#6b7280'; }

  initials(name: string): string {
    return name.slice(0, 2).toUpperCase();
  }

  fmt(n: number): string {
    return n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }
}
