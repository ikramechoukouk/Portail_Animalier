import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

interface DashboardStats {
  total_commandes: number;
  commandes_attente: number;
  total_revenue: number;
  total_produits: number;
  total_clients: number;
  ventes_semaine: { date: string; total: number }[];
  top_produits: { nom: string; total_vendu: number; revenu: number }[];
  repartition_statuts: { statut: string; count: number }[];
  commandes_recentes: { id: number; client: string; statut: string; total_ht: number; date: string }[];
}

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
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css'],
})
export class AdminDashboardComponent implements OnInit {
  private http = inject(HttpClient);

  stats   = signal<DashboardStats | null>(null);
  loading = signal(true);

  totalStatuts = computed(() =>
    (this.stats()?.repartition_statuts ?? []).reduce((s, r) => s + r.count, 0)
  );

  topProductMax = computed(() =>
    Math.max(...(this.stats()?.top_produits ?? []).map(p => p.revenu), 1)
  );

  chartMax = computed(() =>
    Math.max(...(this.stats()?.ventes_semaine ?? []).map(d => d.total), 1)
  );

  get chartPolyline(): string {
    const data = this.stats()?.ventes_semaine ?? [];
    if (data.length < 2) return '';
    const W = 560;
    const max = this.chartMax();
    return data.map((d, i) => {
      const x = (i / (data.length - 1)) * W;
      const y = 10 + (1 - d.total / max) * 90;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }

  get chartArea(): string {
    const data = this.stats()?.ventes_semaine ?? [];
    if (data.length < 2) return '';
    const W = 560;
    return `0,100 ${this.chartPolyline} ${W},100`;
  }

  ngOnInit() { this.load(); }

  private headers() {
    return { Authorization: `Bearer ${localStorage.getItem('access_token') ?? ''}` };
  }

  load() {
    this.loading.set(true);
    this.http.get<DashboardStats>(
      'http://127.0.0.1:8000/api/products/admin/dashboard/',
      { headers: this.headers() }
    ).subscribe({
      next:  d => { this.stats.set(d); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  statutLabel(s: string) { return STATUT_LABELS[s] ?? s; }
  statutColor(s: string) { return STATUT_COLORS[s] ?? '#6b7280'; }

  fmt(n: number) {
    return n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  statutPct(count: number): number {
    const total = this.totalStatuts();
    return total ? Math.round((count / total) * 100) : 0;
  }
}
