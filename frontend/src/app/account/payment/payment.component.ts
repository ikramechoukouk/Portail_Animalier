import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommandeService, Commande } from '../../core/services/commande.service';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="payment-page">

      <div class="page-header">
        <h1>Paiement en ligne</h1>
        <p>Gérez vos méthodes de paiement et payez vos commandes</p>
      </div>

      <!-- ── Commandes en attente de paiement ── -->
      <section class="section-block">
        <div class="section-title">
          <i class="fas fa-clock"></i>
          Commandes en attente de paiement
          <span class="badge-count" *ngIf="pendingOrders().length > 0">
            {{ pendingOrders().length }}
          </span>
        </div>

        <div class="loading-mini" *ngIf="loadingOrders()">
          <div class="spinner-mini"></div>
          <span>Chargement…</span>
        </div>

        <div class="no-pending" *ngIf="!loadingOrders() && pendingOrders().length === 0">
          <i class="fas fa-check-circle"></i>
          Aucune commande en attente de paiement.
        </div>

        <div class="pending-list" *ngIf="!loadingOrders() && pendingOrders().length > 0">
          <div class="pending-item" *ngFor="let o of pendingOrders()">
            <div class="pending-info">
              <span class="pending-id">#{{ o.id }}</span>
              <span class="pending-date">{{ formatDate(o.date_creation) }}</span>
              <span class="pending-articles">{{ o.nb_produits }} article(s)</span>
            </div>
            <div class="pending-right">
              <span class="pending-total">{{ o.total_ht | number:'1.2-2' }} DT</span>
              <button class="btn-pay"
                      [disabled]="payingId() === o.id"
                      (click)="payOrder(o)">
                <span *ngIf="payingId() !== o.id">
                  <i class="fas fa-credit-card"></i> Payer
                </span>
                <span *ngIf="payingId() === o.id" class="dots">
                  <span></span><span></span><span></span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- ── Méthodes de paiement ── -->
      <section class="section-block">
        <div class="section-title">
          <i class="fas fa-wallet"></i>
          Mes méthodes de paiement
        </div>

        <!-- Carte enregistrée (placeholder) -->
        <div class="cards-list">
          <div class="saved-card" *ngFor="let card of savedCards">
            <div class="card-chip">
              <i class="fas fa-microchip"></i>
            </div>
            <div class="card-info">
              <div class="card-number">•••• •••• •••• {{ card.last4 }}</div>
              <div class="card-meta">{{ card.brand }} · Expire {{ card.expiry }}</div>
            </div>
            <div class="card-type-icon">
              <i class="fab" [ngClass]="card.brand === 'Visa' ? 'fa-cc-visa' : 'fa-cc-mastercard'"></i>
            </div>
          </div>
        </div>

        <!-- Formulaire ajouter une carte -->
        <div class="add-card-section">
          <button class="btn-add-card" (click)="showForm.set(!showForm())" >
            <i class="fas" [class.fa-plus]="!showForm()" [class.fa-minus]="showForm()"></i>
            {{ showForm() ? 'Annuler' : 'Ajouter une carte' }}
          </button>

          <form class="card-form" *ngIf="showForm()" (ngSubmit)="addCard()">
            <div class="form-row">
              <div class="form-group full">
                <label>Titulaire de la carte</label>
                <div class="input-wrap">
                  <i class="fas fa-user input-icon"></i>
                  <input type="text" [(ngModel)]="newCard.holder" name="holder"
                         placeholder="Nom Prénom" required />
                </div>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group full">
                <label>Numéro de carte</label>
                <div class="input-wrap">
                  <i class="fas fa-credit-card input-icon"></i>
                  <input type="text" [(ngModel)]="newCard.number" name="number"
                         placeholder="0000 0000 0000 0000"
                         maxlength="19" required />
                </div>
              </div>
            </div>
            <div class="form-row two-col">
              <div class="form-group">
                <label>Date d'expiration</label>
                <div class="input-wrap">
                  <i class="fas fa-calendar input-icon"></i>
                  <input type="text" [(ngModel)]="newCard.expiry" name="expiry"
                         placeholder="MM/AA" maxlength="5" required />
                </div>
              </div>
              <div class="form-group">
                <label>CVV</label>
                <div class="input-wrap">
                  <i class="fas fa-lock input-icon"></i>
                  <input type="password" [(ngModel)]="newCard.cvv" name="cvv"
                         placeholder="•••" maxlength="4" required />
                </div>
              </div>
            </div>

            <div class="secure-note">
              <i class="fas fa-shield-halved"></i>
              Paiement sécurisé SSL — vos données sont chiffrées
            </div>

            <div class="form-actions">
              <button type="submit" class="btn-submit">
                <i class="fas fa-plus"></i> Enregistrer la carte
              </button>
            </div>
          </form>
        </div>
      </section>

      <!-- ── Toast succès paiement ── -->
      <div class="pay-toast" [class.visible]="showPayToast()">
        <i class="fas fa-circle-check"></i>
        Paiement traité avec succès !
      </div>

    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

    :host {
      --blue:      #1A56DB;
      --blue-dim:  rgba(26,86,219,.07);
      --blue-bdr:  rgba(26,86,219,.18);
      --teal:      #0D9488;
      --teal-dim:  rgba(13,148,136,.08);
      --green:     #16A34A;
      --bg:   #F8F9FC; --card: #FFFFFF; --card2: #F2F4F9;
      --line: rgba(15,20,40,.07);
      --t1: #0D0F1A; --t2: #5A5E78; --t3: #9FA3BC;
      font-family: 'Plus Jakarta Sans', sans-serif; color: var(--t1);
    }

    .payment-page { max-width: 760px; padding: 32px 40px; }

    .page-header { margin-bottom: 32px; }
    .page-header h1 {
      font-family: 'Playfair Display', serif;
      font-size: 26px; font-weight: 500; margin: 0 0 4px; color: var(--t1);
    }
    .page-header p { color: var(--t3); font-size: 13px; margin: 0; }

    /* ── Section ── */
    .section-block {
      background: var(--card); border: 1px solid var(--line);
      border-radius: 18px; padding: 24px 26px; margin-bottom: 22px;
      box-shadow: 0 1px 5px rgba(0,0,0,.04);
    }
    .section-title {
      display: flex; align-items: center; gap: 9px;
      font-size: 14px; font-weight: 700; color: var(--t1);
      margin-bottom: 20px;
    }
    .section-title i { color: var(--blue); font-size: 15px; }
    .badge-count {
      background: var(--blue); color: #fff;
      font-size: 11px; font-weight: 700;
      padding: 2px 8px; border-radius: 50px; margin-left: 2px;
    }

    /* ── Loading mini ── */
    .loading-mini {
      display: flex; align-items: center; gap: 10px;
      color: var(--t3); font-size: 13px; padding: 12px 0;
    }
    .spinner-mini {
      width: 18px; height: 18px;
      border: 2px solid var(--line); border-top-color: var(--blue);
      border-radius: 50%; animation: spin .8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* ── Pending orders ── */
    .no-pending {
      display: flex; align-items: center; gap: 9px;
      color: var(--green); font-size: 13.5px; font-weight: 500;
      padding: 12px 0;
    }
    .no-pending i { font-size: 16px; }

    .pending-list { display: flex; flex-direction: column; gap: 10px; }
    .pending-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 18px;
      background: var(--bg); border: 1px solid var(--line);
      border-radius: 12px; gap: 16px;
      transition: border-color .2s;
    }
    .pending-item:hover { border-color: var(--blue-bdr); }

    .pending-info { display: flex; align-items: center; gap: 14px; flex: 1; }
    .pending-id   { font-weight: 800; color: var(--blue); font-size: 14px; }
    .pending-date { font-size: 12.5px; color: var(--t3); }
    .pending-articles { font-size: 12.5px; color: var(--t2); }

    .pending-right { display: flex; align-items: center; gap: 14px; flex-shrink: 0; }
    .pending-total {
      font-family: 'Playfair Display', serif;
      font-size: 17px; font-weight: 600; color: var(--t1);
    }

    .btn-pay {
      padding: 9px 20px;
      background: var(--blue); color: #fff;
      border: none; border-radius: 50px;
      font-size: 13px; font-weight: 700; font-family: inherit;
      cursor: pointer;
      display: flex; align-items: center; gap: 7px;
      transition: background .2s, transform .15s;
    }
    .btn-pay:hover:not(:disabled) { background: #1648C6; transform: translateY(-1px); }
    .btn-pay:disabled { opacity: .5; cursor: not-allowed; }

    .dots { display: flex; gap: 4px; align-items: center; }
    .dots span {
      width: 6px; height: 6px; border-radius: 50%;
      background: rgba(255,255,255,.85);
      animation: dot .9s ease-in-out infinite;
    }
    .dots span:nth-child(2) { animation-delay: .15s; }
    .dots span:nth-child(3) { animation-delay: .3s; }
    @keyframes dot { 0%,80%,100%{transform:scale(.7);opacity:.5}40%{transform:scale(1);opacity:1} }

    /* ── Saved cards ── */
    .cards-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }
    .saved-card {
      display: flex; align-items: center; gap: 16px;
      padding: 16px 20px;
      background: linear-gradient(135deg, #1e3a6e, #2d5db7);
      border-radius: 14px; color: #fff;
    }
    .card-chip i { font-size: 22px; opacity: .7; }
    .card-info { flex: 1; }
    .card-number { font-size: 16px; font-weight: 700; letter-spacing: .15em; margin-bottom: 4px; }
    .card-meta   { font-size: 11.5px; opacity: .7; }
    .card-type-icon i { font-size: 34px; opacity: .85; }

    /* ── Add card ── */
    .btn-add-card {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 20px;
      background: var(--card2); border: 1.5px dashed var(--line);
      color: var(--t2); border-radius: 11px;
      font-size: 13.5px; font-weight: 600; font-family: inherit;
      cursor: pointer; transition: all .2s; width: 100%;
      justify-content: center;
    }
    .btn-add-card:hover {
      background: var(--blue-dim);
      border-color: var(--blue-bdr);
      color: var(--blue);
    }

    .card-form {
      margin-top: 18px;
      display: flex; flex-direction: column; gap: 14px;
      animation: fadeIn .25s ease;
    }
    @keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }

    .form-row        { display: flex; gap: 14px; }
    .form-row.two-col { }
    .form-group      { display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .form-group.full { flex: 1 1 100%; }
    .form-group label { font-size: 11.5px; font-weight: 700; color: var(--t2); text-transform: uppercase; letter-spacing: .06em; }

    .input-wrap { position: relative; }
    .input-icon {
      position: absolute; left: 13px; top: 50%;
      transform: translateY(-50%); color: var(--t3); font-size: 13px;
      pointer-events: none;
    }
    .input-wrap input {
      width: 100%; padding: 11px 14px 11px 38px;
      border: 1px solid var(--line); border-radius: 10px;
      background: var(--bg); color: var(--t1);
      font-family: inherit; font-size: 13.5px; outline: none;
      transition: border-color .2s, box-shadow .2s;
    }
    .input-wrap input:focus {
      border-color: var(--blue-bdr);
      box-shadow: 0 0 0 3px var(--blue-dim);
      background: var(--card);
    }

    .secure-note {
      display: flex; align-items: center; gap: 7px;
      font-size: 12px; color: var(--teal);
      padding: 10px 14px;
      background: var(--teal-dim);
      border: 1px solid rgba(13,148,136,.15);
      border-radius: 9px;
    }
    .secure-note i { font-size: 13px; }

    .form-actions { display: flex; justify-content: flex-end; }
    .btn-submit {
      padding: 11px 26px;
      background: var(--blue); color: #fff;
      border: none; border-radius: 50px;
      font-size: 14px; font-weight: 700; font-family: inherit;
      cursor: pointer;
      display: flex; align-items: center; gap: 8px;
      transition: background .2s, transform .15s;
    }
    .btn-submit:hover { background: #1648C6; transform: translateY(-1px); }

    /* ── Toast ── */
    .pay-toast {
      position: fixed; bottom: 2rem; left: 50%;
      transform: translateX(-50%) translateY(120px);
      background: #16A34A; color: #fff;
      padding: 0.9rem 1.75rem; border-radius: 12px;
      font-size: 14px; font-weight: 600;
      display: flex; align-items: center; gap: 9px;
      box-shadow: 0 8px 32px rgba(22,163,74,.35);
      z-index: 9999;
      transition: transform .35s cubic-bezier(.34,1.56,.64,1);
      pointer-events: none;
    }
    .pay-toast.visible { transform: translateX(-50%) translateY(0); }
    .pay-toast i { font-size: 16px; }

    @media (max-width: 600px) {
      .payment-page { padding: 20px 16px; }
      .pending-info { flex-wrap: wrap; gap: 6px; }
      .form-row.two-col { flex-direction: column; }
    }
  `]
})
export class PaymentComponent implements OnInit {
  private svc = inject(CommandeService);

  orders        = signal<Commande[]>([]);
  loadingOrders = signal(true);
  payingId      = signal<number | null>(null);
  showPayToast  = signal(false);
  showForm      = signal(false);

  savedCards = [
    { last4: '4242', brand: 'Visa',       expiry: '12/26' },
    { last4: '5353', brand: 'Mastercard', expiry: '08/25' },
  ];

  newCard = { holder: '', number: '', expiry: '', cvv: '' };

  ngOnInit() {
    this.svc.getMesCommandes().subscribe({
      next:  (data) => { this.orders.set(data); this.loadingOrders.set(false); },
      error: ()     => this.loadingOrders.set(false)
    });
  }

  pendingOrders() {
    return this.orders().filter(o => o.statut === 'EN_ATTENTE');
  }

  payOrder(o: Commande) {
    this.payingId.set(o.id);
    // Simulation d'un paiement (2s) — à connecter à Stripe/Konnect/etc.
    setTimeout(() => {
      this.payingId.set(null);
      this.showPayToast.set(true);
      setTimeout(() => this.showPayToast.set(false), 3000);
    }, 2000);
  }

  addCard() {
    this.savedCards.push({
      last4: this.newCard.number.slice(-4) || '0000',
      brand: this.newCard.number.startsWith('4') ? 'Visa' : 'Mastercard',
      expiry: this.newCard.expiry,
    });
    this.newCard = { holder: '', number: '', expiry: '', cvv: '' };
    this.showForm.set(false);
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
}
