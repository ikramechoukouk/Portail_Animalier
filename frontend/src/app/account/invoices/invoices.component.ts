import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CommandeService } from '../../core/services/commande.service';

interface InvoiceView {
  id:          string;
  commandeId:  number;
  date:        string;
  total:       number;
  statut:      string;
  adresse:     string;
  telephone:   string;
  nb_produits: number;
}

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="invoices-page">

      <!-- ── Header ── -->
      <div class="page-header">
        <div>
          <h1><i class="fas fa-file-invoice"></i> Mes Factures</h1>
          <p>{{ invoices().length }} facture{{ invoices().length !== 1 ? 's' : '' }} générée{{ invoices().length !== 1 ? 's' : '' }}</p>
        </div>
      </div>

      <!-- ── Loading ── -->
      <div class="loading-state" *ngIf="loading()">
        <div class="spinner"></div>
        <p>Chargement…</p>
      </div>

      <!-- ── Erreur ── -->
      <div class="error-banner" *ngIf="error()">
        <span><i class="fas fa-exclamation-triangle"></i> {{ error() }}</span>
        <button type="button" (click)="load()">Réessayer</button>
      </div>

      <ng-container *ngIf="!loading()">

        <!-- ── Résumé ── -->
        <div class="summary-row">
          <div class="sum-card paid">
            <div class="sum-icon"><i class="fas fa-check-circle"></i></div>
            <div>
              <div class="sum-val">{{ totalLivrees() | number:'1.2-2' }} DT</div>
              <div class="sum-lbl">Commandes livrées</div>
            </div>
          </div>
          <div class="sum-card pending">
            <div class="sum-icon"><i class="fas fa-clock"></i></div>
            <div>
              <div class="sum-val">{{ totalEnCours() | number:'1.2-2' }} DT</div>
              <div class="sum-lbl">En cours</div>
            </div>
          </div>
          <div class="sum-card total">
            <div class="sum-icon"><i class="fas fa-receipt"></i></div>
            <div>
              <div class="sum-val">{{ totalAll() | number:'1.2-2' }} DT</div>
              <div class="sum-lbl">Total facturé</div>
            </div>
          </div>
        </div>

        <!-- ── Tableau ── -->
        <div class="invoices-table-wrap">
          <table class="invoices-table">
            <thead>
              <tr>
                <th>N° Facture</th>
                <th>Commande</th>
                <th>Date</th>
                <th>Articles</th>
                <th>Montant</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let inv of invoices()"
                  (click)="selected.set(inv)"
                  [class.selected]="selected()?.commandeId === inv.commandeId">
                <td><span class="inv-id">{{ inv.id }}</span></td>
                <td><span class="order-ref">#{{ inv.commandeId }}</span></td>
                <td>{{ inv.date }}</td>
                <td>{{ inv.nb_produits }} article{{ inv.nb_produits > 1 ? 's' : '' }}</td>
                <td><strong>{{ inv.total | number:'1.2-2' }} DT</strong></td>
                <td>
                  <span class="inv-status" [ngClass]="cssStatut(inv.statut)">
                    <i [class]="iconStatut(inv.statut)"></i>
                    {{ statutLabel(inv.statut) }}
                  </span>
                </td>
                <td class="actions-cell">
                  <button type="button"
                          class="btn-pay"
                          *ngIf="inv.statut === 'EN_ATTENTE'"
                          [disabled]="payingId() === inv.commandeId"
                          (click)="$event.stopPropagation(); payer(inv.commandeId)"
                          title="Payer cette commande">
                    <i class="fas fa-credit-card"></i>
                    {{ payingId() === inv.commandeId ? 'Redirection…' : 'Payer' }}
                  </button>
                  <button type="button"
                          class="btn-receipt"
                          *ngIf="isPaid(inv.statut)"
                          (click)="$event.stopPropagation(); printReceipt(inv)"
                          title="Imprimer le reçu">
                    <i class="fas fa-print"></i> Reçu
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- ── Aperçu facture sélectionnée ── -->
        <div class="invoice-preview" *ngIf="selected()">
          <div class="preview-header">
            <h3><i class="fas fa-file-alt"></i> Aperçu — {{ selected()!.id }}</h3>
            <div class="preview-actions">
              <button type="button"
                      class="btn-receipt"
                      *ngIf="isPaid(selected()!.statut)"
                      (click)="printReceipt(selected()!)">
                <i class="fas fa-print"></i> Imprimer le reçu
              </button>
              <button type="button" class="close-preview" (click)="selected.set(null)">
                <i class="fas fa-times"></i>
              </button>
            </div>
          </div>
          <div class="invoice-doc">
            <div class="inv-doc-header">
              <div class="inv-brand">
                <div class="inv-brand-icon"><i class="fas fa-paw"></i></div>
                <div>
                  <div class="inv-brand-name">PetWorld</div>
                  <div class="inv-brand-sub">Sfax, Tunisie</div>
                </div>
              </div>
              <div class="inv-meta">
                <div class="inv-meta-row"><span>Facture :</span><strong>{{ selected()!.id }}</strong></div>
                <div class="inv-meta-row"><span>Date :</span><strong>{{ selected()!.date }}</strong></div>
                <div class="inv-meta-row"><span>Adresse :</span><strong>{{ selected()!.adresse }}</strong></div>
                <div class="inv-meta-row" *ngIf="selected()!.telephone">
                  <span>Téléphone :</span><strong>{{ selected()!.telephone }}</strong>
                </div>
                <div class="inv-meta-row">
                  <span>Statut :</span>
                  <span class="inv-status" [ngClass]="cssStatut(selected()!.statut)">
                    <i [class]="iconStatut(selected()!.statut)"></i>
                    {{ statutLabel(selected()!.statut) }}
                  </span>
                </div>
              </div>
            </div>
            <div class="inv-summary">
              <div class="inv-summary-row">
                <span>Référence commande</span>
                <span>#{{ selected()!.commandeId }}</span>
              </div>
              <div class="inv-summary-row">
                <span>Nombre d'articles</span>
                <span>{{ selected()!.nb_produits }}</span>
              </div>
              <div class="inv-total-row">
                <span><strong>Total TTC</strong></span>
                <span><strong>{{ selected()!.total | number:'1.2-2' }} DT</strong></span>
              </div>
            </div>
          </div>
        </div>

        <!-- ── État vide ── -->
        <div class="empty-state" *ngIf="invoices().length === 0">
          <div class="empty-icon"><i class="fas fa-file-invoice"></i></div>
          <h3>Aucune facture</h3>
          <p>Vos factures apparaîtront ici après validation de vos commandes.</p>
        </div>

      </ng-container>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

    :host {
      --purple:      #702582;
      --purple-dark: #5a1d6a;
      --purple-dim:  rgba(112,37,130,.07);
      --purple-bdr:  rgba(112,37,130,.18);
      --orange:      #d97706;
      --orange-dim:  rgba(217,119,6,.09);
      --orange-bdr:  rgba(217,119,6,.2);
      --red:         #dc2626;
      --red-dim:     rgba(220,38,38,.08);
      --green:       #16a34a;
      --green-dim:   rgba(22,163,74,.08);
      --bg:   #F8F9FC;
      --card: #FFFFFF;
      --card2:#F2F4F9;
      --line: rgba(15,20,40,.07);
      --t1: #0D0F1A; --t2: #5A5E78; --t3: #9FA3BC;
      font-family: 'Plus Jakarta Sans', sans-serif;
      color: var(--t1);
      display: block;
    }

    .invoices-page { max-width: 1000px; padding: 32px 40px; }

    .page-header { margin-bottom: 28px; }
    .page-header h1 {
      font-family: 'Playfair Display', serif;
      font-size: 26px; font-weight: 500; margin: 0 0 4px;
      display: flex; align-items: center; gap: 10px;
    }
    .page-header h1 i { color: var(--purple); font-size: 20px; }
    .page-header p { color: var(--t3); font-size: 13px; margin: 0; }

    .loading-state { text-align: center; padding: 60px; color: var(--t3); }
    .spinner {
      width: 32px; height: 32px; border: 3px solid var(--line);
      border-top-color: var(--purple); border-radius: 50%;
      animation: spin .8s linear infinite; margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .error-banner {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 18px; background: var(--red-dim);
      border: 1px solid rgba(220,38,38,.2);
      border-radius: 10px; margin-bottom: 20px; color: var(--red); font-size: 13px;
    }
    .error-banner button {
      padding: 6px 14px; border-radius: 8px;
      border: 1px solid rgba(220,38,38,.3); background: transparent;
      color: var(--red); cursor: pointer; font-size: 12px;
    }

    /* Summary */
    .summary-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; margin-bottom: 28px; }
    .sum-card {
      display: flex; align-items: center; gap: 14px;
      padding: 18px 20px; border-radius: 14px;
      border: 1px solid var(--line); background: var(--card);
      box-shadow: 0 1px 4px rgba(0,0,0,.04);
    }
    .sum-card.paid    { background: var(--green-dim);  border-color: rgba(22,163,74,.2); }
    .sum-card.pending { background: var(--orange-dim); border-color: var(--orange-bdr); }
    .sum-card.total   { background: var(--purple-dim); border-color: var(--purple-bdr); }
    .sum-icon {
      width: 44px; height: 44px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-size: 18px; flex-shrink: 0;
    }
    .sum-card.paid    .sum-icon { background: rgba(22,163,74,.12);  color: var(--green); }
    .sum-card.pending .sum-icon { background: rgba(217,119,6,.12);  color: var(--orange); }
    .sum-card.total   .sum-icon { background: var(--purple-dim);    color: var(--purple); }
    .sum-val { font-family: 'Playfair Display', serif; font-size: 20px; font-weight: 500; color: var(--t1); }
    .sum-lbl { font-size: 12px; color: var(--t3); margin-top: 2px; }

    /* Table */
    .invoices-table-wrap {
      background: var(--card); border: 1px solid var(--line);
      border-radius: 14px; overflow: hidden;
      margin-bottom: 20px; box-shadow: 0 1px 4px rgba(0,0,0,.04);
    }
    .invoices-table { width: 100%; border-collapse: collapse; }
    .invoices-table th {
      padding: 13px 18px; text-align: left;
      font-size: 10.5px; font-weight: 700;
      text-transform: uppercase; letter-spacing: .1em;
      color: var(--t3); border-bottom: 1px solid var(--line); background: var(--bg);
    }
    .invoices-table td { padding: 14px 18px; font-size: 13.5px; border-bottom: 1px solid var(--line); }
    .invoices-table tr:last-child td { border-bottom: none; }
    .invoices-table tbody tr { cursor: pointer; transition: background .15s; }
    .invoices-table tbody tr:hover { background: var(--bg); }
    .invoices-table tbody tr.selected { background: var(--purple-dim); }

    .inv-id    { color: var(--purple); font-weight: 700; font-size: 13px; }
    .order-ref { color: var(--t3); font-weight: 500; }

    .inv-status {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 11px; border-radius: 20px; font-size: 12px; font-weight: 600;
    }
    .livree   { background: var(--green-dim);  color: var(--green); }
    .payee    { background: var(--purple-dim); color: var(--purple); }
    .en-cours { background: var(--orange-dim); color: var(--orange); }
    .annulee  { background: var(--red-dim);    color: var(--red); }

    .actions-cell { white-space: nowrap; }

    .btn-pay {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 6px 14px; border-radius: 8px;
      border: 1.5px solid var(--orange-bdr);
      background: var(--orange-dim); color: var(--orange);
      font-size: 12px; font-weight: 600;
      cursor: pointer; font-family: inherit; transition: all .2s; white-space: nowrap;
    }
    .btn-pay:hover:not(:disabled) { background: var(--orange); color: #fff; border-color: var(--orange); }
    .btn-pay:disabled { opacity: .6; cursor: not-allowed; }

    .btn-receipt {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 6px 14px; border-radius: 8px;
      border: 1.5px solid var(--purple-bdr);
      background: var(--purple-dim); color: var(--purple);
      font-size: 12px; font-weight: 600;
      cursor: pointer; font-family: inherit; transition: all .2s; white-space: nowrap;
    }
    .btn-receipt:hover { background: var(--purple); color: #fff; border-color: var(--purple); }

    /* Preview */
    .invoice-preview {
      background: var(--card); border: 1px solid var(--line);
      border-radius: 14px; overflow: hidden;
      box-shadow: 0 1px 4px rgba(0,0,0,.04); margin-top: 4px;
    }
    .preview-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 22px; border-bottom: 1px solid var(--line); background: var(--bg);
    }
    .preview-header h3 { margin: 0; font-size: 14.5px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
    .preview-header h3 i { color: var(--purple); }
    .preview-actions { display: flex; align-items: center; gap: 8px; }
    .close-preview {
      background: var(--card2); border: 1px solid var(--line); color: var(--t3);
      width: 30px; height: 30px; border-radius: 8px; cursor: pointer; font-size: 12px;
      display: flex; align-items: center; justify-content: center; transition: all .2s;
    }
    .close-preview:hover { background: var(--red-dim); color: var(--red); border-color: rgba(220,38,38,.2); }

    .invoice-doc { padding: 28px; }
    .inv-doc-header {
      display: flex; justify-content: space-between; align-items: flex-start;
      margin-bottom: 26px; padding-bottom: 20px; border-bottom: 1px solid var(--line);
    }
    .inv-brand { display: flex; gap: 14px; align-items: center; }
    .inv-brand-icon {
      width: 50px; height: 50px; border-radius: 14px;
      background: var(--purple-dim); border: 1.5px solid var(--purple-bdr);
      display: flex; align-items: center; justify-content: center;
      font-size: 22px; color: var(--purple);
    }
    .inv-brand-name { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 500; color: var(--purple); }
    .inv-brand-sub  { font-size: 12px; color: var(--t3); margin-top: 2px; }
    .inv-meta-row   { display: flex; gap: 12px; font-size: 13px; margin-bottom: 7px; align-items: center; }
    .inv-meta-row span:first-child { color: var(--t3); min-width: 90px; }

    .inv-summary { border-top: 1px solid var(--line); padding-top: 18px; }
    .inv-summary-row {
      display: flex; justify-content: space-between;
      padding: 9px 0; font-size: 13.5px; border-bottom: 1px solid var(--line);
    }
    .inv-total-row {
      display: flex; justify-content: space-between;
      padding: 14px 16px;
      background: var(--purple-dim); border: 1px solid var(--purple-bdr);
      border-radius: 10px; margin-top: 10px; font-size: 15px;
    }

    .empty-state { text-align: center; padding: 60px 20px; }
    .empty-icon { font-size: 52px; color: var(--purple); opacity: .3; margin-bottom: 16px; }
    .empty-state h3 { font-size: 18px; font-family: 'Playfair Display', serif; margin-bottom: 8px; }
    .empty-state p { color: var(--t3); font-size: 14px; }

    @media (max-width: 720px) {
      .summary-row { grid-template-columns: 1fr; }
      .invoices-page { padding: 20px 16px; }
      .invoices-table th:nth-child(4),
      .invoices-table td:nth-child(4) { display: none; }
    }
  `]
})
export class InvoicesComponent implements OnInit {
  private svc = inject(CommandeService);

  invoices  = signal<InvoiceView[]>([]);
  loading   = signal(true);
  error     = signal<string | null>(null);
  selected  = signal<InvoiceView | null>(null);
  payingId  = signal<number | null>(null);

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.svc.getMesCommandes().subscribe({
      next: (cmds) => {
        this.invoices.set(cmds.map(c => ({
          id:          `FAC-${new Date(c.date_creation).getFullYear()}-${String(c.id).padStart(3, '0')}`,
          commandeId:  c.id,
          date:        new Date(c.date_creation).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
          total:       Number(c.total_ht),
          statut:      c.statut,
          adresse:     c.adresse_livraison,
          telephone:   c.numero_telephone,
          nb_produits: c.nb_produits,
        })));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les factures.');
        this.loading.set(false);
      }
    });
  }

  totalLivrees() {
    return this.invoices().filter(i => this.isPaid(i.statut)).reduce((s, i) => s + i.total, 0);
  }
  totalEnCours() {
    return this.invoices().filter(i => !this.isPaid(i.statut) && i.statut !== 'ANNULEE').reduce((s, i) => s + i.total, 0);
  }
  totalAll() {
    return this.invoices().filter(i => i.statut !== 'ANNULEE').reduce((s, i) => s + i.total, 0);
  }

  isPaid(s: string): boolean {
    return s === 'LIVREE' || s === 'PAIEMENT_CONFIRME';
  }

  statutLabel(s: string): string {
    const m: Record<string, string> = {
      LIVREE:            'Livrée',
      PAIEMENT_CONFIRME: 'Payée',
      EN_ATTENTE:        'En attente',
      EN_PREPARATION:    'En préparation',
      EXPEDIEE:          'Expédiée',
      ANNULEE:           'Annulée',
    };
    return m[s] ?? s;
  }

  iconStatut(s: string): string {
    const m: Record<string, string> = {
      LIVREE:            'fas fa-check-circle',
      PAIEMENT_CONFIRME: 'fas fa-check-circle',
      EN_ATTENTE:        'fas fa-clock',
      EN_PREPARATION:    'fas fa-box-open',
      EXPEDIEE:          'fas fa-truck',
      ANNULEE:           'fas fa-times-circle',
    };
    return m[s] ?? 'fas fa-circle';
  }

  cssStatut(s: string): string {
    if (s === 'LIVREE')            return 'livree';
    if (s === 'PAIEMENT_CONFIRME') return 'payee';
    if (s === 'ANNULEE')           return 'annulee';
    return 'en-cours';
  }

  payer(id: number): void {
    this.payingId.set(id);
    this.svc.repayCommande(id).subscribe({
      next: (res) => { window.location.href = res.checkout_url; },
      error: () => {
        alert('Erreur lors de la redirection vers le paiement.');
        this.payingId.set(null);
      }
    });
  }

  printReceipt(inv: InvoiceView): void {
    const date = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    const statutTxt = inv.statut === 'LIVREE' ? 'livrée' : 'payée';
    const w = window.open('', '_blank', 'width=700,height=900');
    if (!w) return;

    w.document.write(`<!DOCTYPE html>
<html lang="fr"><head>
<meta charset="UTF-8"/>
<title>Reçu ${inv.id}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Segoe UI',Arial,sans-serif;color:#0D0F1A;background:#fff;padding:40px}
.receipt{max-width:580px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden}
.receipt-header{background:linear-gradient(135deg,#3b0764,#702582);color:#fff;padding:28px 32px;display:flex;justify-content:space-between;align-items:center}
.brand-name{font-size:24px;font-weight:700;letter-spacing:-.3px}
.brand-sub{font-size:12px;opacity:.75;margin-top:2px}
.inv-number{text-align:right}
.inv-number .lbl{font-size:11px;opacity:.7;text-transform:uppercase;letter-spacing:.08em}
.inv-number .val{font-size:18px;font-weight:700;margin-top:4px}
.status-banner{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;font-size:13px;font-weight:600;background:#f0fdf4;color:#16a34a;border-bottom:1px solid #dcfce7}
.receipt-info{padding:24px 32px;border-bottom:1px solid #f3f4f6}
.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.lbl{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#9FA3BC;margin-bottom:4px}
.val{font-size:13.5px;color:#0D0F1A;font-weight:500}
.receipt-details{padding:24px 32px;border-bottom:1px solid #f3f4f6}
.detail-row{display:flex;justify-content:space-between;padding:9px 0;font-size:13.5px;border-bottom:1px solid #f9fafb}
.detail-row:last-child{border-bottom:none}
.detail-row .lbl{color:#5A5E78;font-size:13.5px;font-weight:400;text-transform:none;letter-spacing:0}
.receipt-total{display:flex;justify-content:space-between;align-items:center;padding:20px 32px;background:linear-gradient(135deg,rgba(112,37,130,.06),rgba(112,37,130,.03));border-top:2px solid rgba(112,37,130,.15)}
.total-label{font-size:15px;font-weight:600}
.total-value{font-size:22px;font-weight:800;color:#702582}
.receipt-footer{padding:16px 32px;text-align:center;font-size:11.5px;color:#9FA3BC;border-top:1px solid #f3f4f6;background:#fafafa;line-height:1.8}
.btn-print{margin-top:12px;padding:8px 24px;border:none;border-radius:8px;background:#702582;color:#fff;font-size:13px;font-weight:600;cursor:pointer}
@media print{body{padding:0}.receipt{border:none;border-radius:0}.btn-print{display:none}}
</style></head>
<body><div class="receipt">
<div class="receipt-header">
  <div><div class="brand-name">PetWorld</div><div class="brand-sub">Sfax, Tunisie</div></div>
  <div class="inv-number"><div class="lbl">Facture</div><div class="val">${inv.id}</div></div>
</div>
<div class="status-banner">&#10003; Commande ${statutTxt} — Reçu valide</div>
<div class="receipt-info">
  <div class="info-grid">
    <div><div class="lbl">Date</div><div class="val">${inv.date}</div></div>
    <div><div class="lbl">Référence commande</div><div class="val">#${inv.commandeId}</div></div>
    <div><div class="lbl"></div><div class="val">${inv.adresse}</div></div>
    <div><div class="lbl">Téléphone</div><div class="val">${inv.telephone || '—'}</div></div>
  </div>
</div>
<div class="receipt-details">
  <div class="detail-row"><span class="lbl">Nombre d'articles</span><span>${inv.nb_produits} article${inv.nb_produits > 1 ? 's' : ''}</span></div>
  <div class="detail-row"><span class="lbl">Sous-total HT</span><span>${inv.total.toFixed(2)} DT</span></div>
  <div class="detail-row"><span class="lbl">TVA</span><span>Incluse</span></div>
</div>
<div class="receipt-total">
  <span class="total-label">Total TTC</span>
  <span class="total-value">${inv.total.toFixed(2)} DT</span>
</div>
<div class="receipt-footer">
  Merci pour votre confiance &mdash; PetWorld &bull; Sfax, Tunisie<br/>
  Document généré le ${date}<br/>
  <button class="btn-print" onclick="window.print()">Imprimer</button>
</div>
</div>
<script>setTimeout(()=>window.print(),400);<\/script>
</body></html>`);
    w.document.close();
  }
}
