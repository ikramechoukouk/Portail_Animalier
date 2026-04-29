import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommandeService, Commande } from '../../core/services/commande.service';


@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="orders-page">
      <div class="page-header">
        <div>
          <h1>Mes Commandes</h1>
          <p>{{ orders().length }} commandes au total</p>
        </div>
        <a class="new-order-btn" routerLink="/shop">
          <i class="fas fa-plus"></i> Nouvelle commande
        </a>
      </div>

      <!-- Chargement -->
      <div class="loading-state" *ngIf="loading()">
        <div class="spinner"></div>
        <p>Chargement de vos commandes…</p>
      </div>

      <!-- Erreur -->
      <div class="error-banner" *ngIf="error()">
        <span>⚠️ {{ error() }}</span>
        <button (click)="loadCommandes()">Réessayer</button>
      </div>

      <ng-container *ngIf="!loading()">
        <div class="filters-bar">
          <div class="filter-tabs">
            <button *ngFor="let f of filters" class="filter-tab"
              [class.active]="activeFilter() === f.key"
              (click)="activeFilter.set(f.key)">
              {{ f.label }}
              <span class="filter-count" *ngIf="countByStatus(f.key) > 0">{{ countByStatus(f.key) }}</span>
            </button>
          </div>
          <div class="search-order">
            <i class="fas fa-magnifying-glass"></i>
            <input [(ngModel)]="searchQuery" placeholder="N° commande…" />
          </div>
        </div>

        <div class="orders-list">
          <div class="order-card" *ngFor="let o of filteredOrders()">
            <div class="order-card-header">
              <div class="order-id-section">
                <span class="order-num">#{{ o.id }}</span>
                <span class="order-date">{{ formatDate(o.date_creation) }}</span>
              </div>
              <div class="order-badges">
                <span class="status-badge" [ngClass]="cssStatut(o.statut)">{{ statutLabel(o.statut) }}</span>
                <span class="total-badge">{{ o.total_ht | number:'1.2-2' }} DT</span>
              </div>
            </div>

            <div class="order-items-row">
              <div class="order-item" *ngFor="let ligne of o.lignes">
                <div class="item-icon"></div>
                <div class="item-detail">
                  <div class="item-name">Produit #{{ ligne.produit }}</div>
                  <div class="item-qty">x{{ ligne.quantite }}</div>
                </div>
              </div>
            </div>

            <!-- Tracking visuel pour les commandes expédiées -->
            <div class="tracking-bar" *ngIf="o.statut === 'EXPEDIEE'">
              <div class="tracking-steps">
                <div class="t-step done"><div class="t-dot">✓</div><span>Confirmée</span></div>
                <div class="t-line done"></div>
                <div class="t-step done"><div class="t-dot">✓</div><span>Préparée</span></div>
                <div class="t-line active"></div>
                <div class="t-step active"><div class="t-dot">🚚</div><span>En route</span></div>
                <div class="t-line"></div>
                <div class="t-step"><div class="t-dot">🏠</div><span>Livrée</span></div>
              </div>
            </div>

            <div class="order-card-footer">
              <span class="delivery-addr">
                <i class="fas fa-location-dot"></i> {{ o.adresse_livraison }}
              </span>
              <div class="order-actions">
                <button class="action-btn primary" (click)="toggleNote(o.id)" [class.note-open]="isNoteOpen(o.id)">
                  <i class="fas fa-comment-dots"></i>
                  {{ isNoteOpen(o.id) ? 'Fermer' : 'Commentaire' }}
                </button>
                <button class="action-btn pay"
                  *ngIf="o.statut === 'EN_ATTENTE'"
                  [disabled]="payingId() === o.id"
                  (click)="payer(o.id)">
                  <i class="fas fa-credit-card"></i>
                  {{ payingId() === o.id ? 'Redirection…' : 'Payer' }}
                </button>
                <button class="action-btn danger"
                  *ngIf="o.statut === 'EN_ATTENTE'"
                  [disabled]="cancellingId() === o.id"
                  (click)="annuler(o.id)">
                  <i class="fas fa-xmark"></i>
                  {{ cancellingId() === o.id ? 'Annulation…' : 'Annuler' }}
                </button>
              </div>
            </div>

            <!-- Note / Commentaire section -->
            <div class="note-section" *ngIf="isNoteOpen(o.id)">
              <div class="note-label"><i class="fas fa-sticky-note"></i> Ma note sur cette commande</div>
              <textarea class="note-textarea"
                [ngModel]="getNoteText(o.id)"
                (ngModelChange)="setNoteText(o.id, $event)"
                placeholder="Ajoutez un commentaire ou une note sur cette commande…"
                rows="3">
              </textarea>
              <div class="note-footer">
                <span class="note-hint">Sauvegardé localement</span>
                <button class="note-save-btn" (click)="saveNote(o.id)">
                  <i class="fas fa-floppy-disk"></i> Sauvegarder
                </button>
              </div>
            </div>
          </div>

          <div class="empty-state" *ngIf="filteredOrders().length === 0 && !loading()">
            <div class="empty-icon"></div>
            <h3>Aucune commande trouvée</h3>
            <p>Aucune commande ne correspond à vos critères.</p>
            <a class="new-order-btn" routerLink="/shop">Commencer vos achats</a>
          </div>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

    :host {
      /* ── Orange palette (replaces blue) ── */
      --orange:      #F97316;
      --orange-dark: #EA6C0A;
      --orange-dim:  rgba(249,115,22,.07);
      --orange-bdr:  rgba(249,115,22,.22);

      --teal:      #0D9488;
      --teal-dim:  rgba(13,148,136,.08);
      --bg:   #F8F9FC; --card: #FFFFFF; --card2:#F2F4F9;
      --line: rgba(15,20,40,.07);
      --t1: #0D0F1A; --t2: #5A5E78; --t3: #9FA3BC;
      font-family: 'Plus Jakarta Sans', sans-serif; color: var(--t1);
    }

    .orders-page { max-width: 1000px; padding: 32px 40px; }
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:28px; }
    .page-header h1 { font-family:'Playfair Display',serif; font-size:26px; font-weight:500; margin:0 0 4px; }
    .page-header p { color:var(--t3); font-size:13px; margin:0; }

    .new-order-btn {
      background: #5a1d6a; color:#fff; border:none;
      padding:10px 22px; border-radius:50px;
      font-weight:600; font-size:13.5px; cursor:pointer;
      text-decoration:none; display:inline-flex; align-items:center; gap:7px;
    }
    .new-order-btn:hover { background: #a68bad; }

    .loading-state { text-align:center; padding:60px; color:var(--t3); }
    .spinner {
      width:32px; height:32px; border:3px solid var(--line);
      border-top-color:var(--orange); border-radius:50%;
      animation: spin .8s linear infinite; margin:0 auto 12px;
    }
    @keyframes spin { to { transform:rotate(360deg); } }

    .error-banner {
      display:flex; align-items:center; justify-content:space-between;
      padding:12px 18px; background:rgba(239,68,68,.06);
      border:1px solid rgba(239,68,68,.2); border-radius:10px;
      margin-bottom:20px; color:#DC2626; font-size:13px;
    }
    .error-banner button {
      padding:6px 14px; border-radius:8px; border:1px solid rgba(239,68,68,.3);
      background:transparent; color:#DC2626; cursor:pointer; font-size:12px;
    }

    .filters-bar { display:flex; align-items:center; justify-content:space-between; margin-bottom:24px; gap:16px; }
    .filter-tabs { display:flex; gap:4px; background:var(--card); border:1px solid var(--line); border-radius:12px; padding:4px; }
    .filter-tab {
      display:flex; align-items:center; gap:6px;
      padding:7px 16px; border-radius:8px;
      background:transparent; border:none;
      color:var(--t2); font-size:13px; font-weight:500; cursor:pointer; font-family:inherit;
    }
    .filter-tab:hover { background:var(--card2); color:var(--t1); }
    .filter-tab.active { background: #5a1d6a; color:#fff; }
    .filter-count { background:var(--card2); border-radius:20px; font-size:11px; padding:0 6px; color:var(--t3); }
    .filter-tab.active .filter-count { background:rgba(255,255,255,.25); color:#fff; }

    .search-order {
      display:flex; align-items:center; gap:9px;
      background:var(--card); border:1px solid  #5a1d6a; border-radius:10px; padding:9px 14px;
    }
    .search-order i { color:var(--t3); font-size:13px; }
    .search-order input { background:none; border: #5a1d6a; color:var(--t1); font-size:13px; outline:none; width:200px; font-family:inherit; }
    .search-order input::placeholder { color:var(--t3); }

    .orders-list { display:flex; flex-direction:column; gap:14px; }
    .order-card { background:var(--card); border:1px solid var(--line); border-radius:14px; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,.04); }
    .order-card:hover { border-color:var(--orange-bdr); box-shadow:0 4px 20px rgba(249,115,22,.12); }

    .order-card-header { display:flex; justify-content:space-between; align-items:center; padding:16px 22px; border-bottom:1px solid var(--line); background:var(--bg); }
    .order-num { font-weight:700; color:var(--orange); font-size:14.5px; }
    .order-date { color:var(--t3); font-size:12px; margin-left:12px; }
    .order-badges { display:flex; gap:8px; align-items:center; }

    .status-badge { padding:4px 12px; border-radius:20px; font-size:12px; font-weight:600; }
    .livree    { background:rgba(13,148,136,.10); color:var(--teal); }
    .expediee  { background:rgba(249,115,22,.10);  color:var(--orange); }
    .en-preparation { background:rgba(245,158,11,.10); color:#B45309; }
    .annulee   { background:rgba(239,68,68,.10);  color:#DC2626; }
    .en-attente { background:rgba(107,114,128,.10); color:#6B7280; }
    .paiement-confirme { background:rgba(13,148,136,.07); color:var(--teal); }

    .total-badge { background:var(--card2); border:1px solid var(--line); color:var(--t1); padding:4px 13px; border-radius:20px; font-size:13px; font-weight:700; }

    .order-items-row { display:flex; gap:12px; padding:16px 22px; flex-wrap:wrap; }
    .order-item { display:flex; gap:10px; align-items:center; background:var(--bg); border:1px solid var(--line); border-radius:10px; padding:10px 14px; flex:1; min-width:180px; }
    .item-icon { font-size:22px; }
    .item-name { font-size:13px; font-weight:600; color:var(--t1); }
    .item-qty  { font-size:12px; color:var(--t3); }

    .tracking-bar { padding:16px 22px; background:var(--orange-dim); border-top:1px solid var(--orange-bdr); border-bottom:1px solid var(--orange-bdr); }
    .tracking-steps { display:flex; align-items:center; }
    .t-step { display:flex; flex-direction:column; align-items:center; gap:5px; }
    .t-dot { width:32px; height:32px; border-radius:50%; background:var(--card2); border:2px solid var(--line); display:flex; align-items:center; justify-content:center; font-size:13px; }
    .t-step.done .t-dot   { background:var(--teal-dim); border-color:var(--teal); color:var(--teal); }
    .t-step.active .t-dot { background:var(--orange); border-color:var(--orange); }
    .t-step span { font-size:10.5px; color:var(--t3); white-space:nowrap; }
    .t-step.active span { color:var(--orange); font-weight:600; }
    .t-line { flex:1; height:2px; background:var(--line); margin:0 4px 18px; }
    .t-line.done   { background:var(--teal); }
    .t-line.active { background:linear-gradient(90deg, var(--orange), var(--line)); }

    .order-card-footer { display:flex; justify-content:space-between; align-items:center; padding:14px 22px; border-top:1px solid var(--line); }
    .delivery-addr { font-size:12.5px; color:var(--t3); display:flex; align-items:center; gap:6px; }
    .order-actions { display:flex; gap:8px; }

    /* ── Action buttons: wider padding so text always fits ── */
    .action-btn {
      padding: 18px 20px;          /* was 7px 16px → more horizontal room */
      min-width: 110px;            /* guarantees text never clips */
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid;
      font-family: inherit;
      white-space: nowrap;         /* never wraps mid-label */
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .action-btn.primary { background: white; border-color: #5a1d6a; color: #5a1d6a; }
    .action-btn.primary:hover { background: #daa8e7; color:#fff; }
    .action-btn.pay { background:rgba(124,58,237,.08); border-color:rgba(124,58,237,.25); color:#7C3AED; }
    .action-btn.pay:hover { background:#7C3AED; color:#fff; }
    .action-btn.danger { background:transparent; border-color:rgba(239,68,68,.25); color:#DC2626; }
    .action-btn.danger:hover { background:rgba(239,68,68,.07); }
    .action-btn:disabled { opacity:.5; cursor:not-allowed; }

    .empty-state { text-align:center; padding:60px 20px; }
    .empty-icon { font-size:52px; margin-bottom:16px; }
    .empty-state h3 { font-size:18px; font-family:'Playfair Display',serif; margin-bottom:8px; }
    .empty-state p { color:var(--t3); margin-bottom:20px; }

    .action-btn.note-open { background:var(--orange); color:#fff; border-color:var(--orange); }

    .note-section {
      padding:16px 22px; border-top:1px solid  #5a1d6a;
      background:var(--orange-dim); animation: noteIn .18s ease;
    }
    @keyframes noteIn {
      from { opacity:0; transform:translateY(-6px); }
      to   { opacity:1; transform:translateY(0); }
    }
    .note-label {
      font-size:12.5px; font-weight:600; color: #5a1d6a;
      margin-bottom:10px; display:flex; align-items:center; gap:7px;
    }
    .note-textarea {
      width:100%; border:1px solid var(--orange-bdr); border-radius:10px;
      padding:10px 13px; font-size:13px; font-family:inherit; color:var(--t1);
      background:#fff; resize:vertical; outline:none;
      transition:border-color .2s;
    }
    .note-textarea:focus { border-color:var(--orange); }
    .note-footer {
      display:flex; justify-content:space-between; align-items:center;
      margin-top:8px;
    }
    .note-hint { font-size:11px; color:var(--t3); }
    .note-save-btn {
      display:flex; align-items:center; gap:6px;
      padding:7px 18px; border-radius:9px;
      background:var(--orange); color:#fff; border:none;
      font-size:12.5px; font-weight:600; cursor:pointer;
      font-family:inherit; transition:background .2s;
    }
    .note-save-btn:hover { background:var(--orange-dark); }
  `]
})
export class OrdersComponent implements OnInit {
  private svc = inject(CommandeService);

  orders        = signal<Commande[]>([]);
  loading       = signal(true);
  error         = signal<string | null>(null);
  cancellingId  = signal<number | null>(null);
  payingId      = signal<number | null>(null);
  activeFilter  = signal('all');
  searchQuery   = '';

  // Comment / note per order
  expandedNotes = signal<Set<number>>(new Set());
  noteTexts     = signal<Record<number, string>>({});

  filters = [
    { key: 'all',               label: 'Toutes' },
    { key: 'EN_ATTENTE',        label: 'En attente' },
    { key: 'EN_PREPARATION',    label: 'En cours' },
    { key: 'EXPEDIEE',          label: 'En livraison' },
    { key: 'LIVREE',            label: 'Livrées' },
    { key: 'ANNULEE',           label: 'Annulées' },
  ];

  ngOnInit() { this.loadCommandes(); }

  loadCommandes() {
    this.loading.set(true);
    this.error.set(null);
    this.svc.getMesCommandes().subscribe({
      next: (data) => { this.orders.set(data); this.loading.set(false); },
      error: () => { this.error.set('Impossible de charger les commandes.'); this.loading.set(false); }
    });
  }

  filteredOrders() {
    let r = this.orders();
    if (this.activeFilter() !== 'all') r = r.filter(o => o.statut === this.activeFilter());
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      r = r.filter(o => String(o.id).includes(q));
    }
    return r;
  }

  countByStatus(key: string) {
    if (key === 'all') return this.orders().length;
    return this.orders().filter(o => o.statut === key).length;
  }

  payer(id: number) {
    this.payingId.set(id);
    this.svc.repayCommande(id).subscribe({
      next: (res) => { window.location.href = res.checkout_url; },
      error: () => { alert('Erreur lors de la redirection vers le paiement.'); this.payingId.set(null); }
    });
  }

  annuler(id: number) {
    if (!confirm('Confirmer l\'annulation de cette commande ?')) return;
    this.cancellingId.set(id);
    this.svc.annulerCommande(id).subscribe({
      next: () => {
        this.orders.update(list => list.filter(o => o.id !== id));
        this.cancellingId.set(null);
      },
      error: () => {
        alert('Erreur lors de l\'annulation.');
        this.cancellingId.set(null);
      }
    });
  }

  toggleNote(id: number) {
    this.expandedNotes.update(s => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
    if (!this.expandedNotes().has(id)) return;
    const saved = localStorage.getItem(`order_note_${id}`) ?? '';
    this.noteTexts.update(m => ({ ...m, [id]: saved }));
  }

  isNoteOpen(id: number) { return this.expandedNotes().has(id); }

  getNoteText(id: number): string { return this.noteTexts()[id] ?? ''; }

  setNoteText(id: number, val: string) {
    this.noteTexts.update(m => ({ ...m, [id]: val }));
  }

  saveNote(id: number) {
    const txt = this.getNoteText(id).trim();
    if (txt) localStorage.setItem(`order_note_${id}`, txt);
    else localStorage.removeItem(`order_note_${id}`);
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  statutLabel(s: string) {
    const m: Record<string, string> = {
      EN_ATTENTE: '🕐 En attente',
      PAIEMENT_CONFIRME: '✓ Paiement confirmé',
      EN_PREPARATION: '⏳ En préparation',
      EXPEDIEE: '🚚 Expédiée',
      LIVREE: '✓ Livrée',
      ANNULEE: '✕ Annulée',
    };
    return m[s] || s;
  }

  cssStatut(s: string) {
    const m: Record<string, string> = {
      EN_ATTENTE: 'en-attente',
      PAIEMENT_CONFIRME: 'paiement-confirme',
      EN_PREPARATION: 'en-preparation',
      EXPEDIEE: 'expediee',
      LIVREE: 'livree',
      ANNULEE: 'annulee',
    };
    return m[s] || 'en-attente';
  }
}