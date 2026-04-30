import {
  Component, Input, Output, EventEmitter, signal, inject, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CommandeService, Produit, CommandePayload } from '../../core/services/commande.service';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { PromotionService } from '../../core/services/promotion.service';

interface ActivePromo { code: string; remise_pct: number | null; titre: string; }

export interface OrderResult {
  commandeId:   number;
  total:        number;
  totalPayable: number;
  ptsUsed:      number;
}

@Component({
  selector: 'app-quick-order-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="onClose()">
      <div class="modal-panel" (click)="$event.stopPropagation()">

        <button class="modal-close" (click)="onClose()">
          <i class="fas fa-xmark"></i>
        </button>

        <!-- ══ SUCCÈS ══ -->
        <div class="success-screen" *ngIf="step() === 'success'">
          <div class="success-icon-wrap">
            <div class="success-ring" [class.ring-purple]="result()?.ptsUsed"></div>
            <i class="fas fa-check success-check" [class.check-purple]="result()?.ptsUsed"></i>
          </div>
          <h2 class="success-title">Commande enregistrée !</h2>
          <p class="success-sub">Commande <strong>#{{ result()?.commandeId }}</strong> créée avec succès.</p>

          <!-- Remise points affichée -->
          <div class="pts-used-recap" *ngIf="result()?.ptsUsed">
            <i class="fas fa-star"></i>
            {{ result()?.ptsUsed | number }} points utilisés — remise de {{ ((result()?.ptsUsed || 0) / 10) | number:'1.2-2' }} DT appliquée
          </div>

          <!-- Total -->
          <div class="success-total" [class.total-free]="result()?.totalPayable === 0">
            <span>Total à régler</span>
            <strong>{{ result()?.totalPayable === 0 ? 'Gratuit !' : ((result()?.totalPayable || 0) | number:'1.2-2') + ' DT' }}</strong>
          </div>

          <!-- Commande entièrement couverte par les points -->
          <ng-container *ngIf="result()?.totalPayable === 0">
            <div class="free-msg">
              <i class="fas fa-circle-check"></i>
              Votre commande est entièrement payée par vos points fidélité !
            </div>
            <button class="choice-btn choice-later" style="width:100%;margin-top:8px" (click)="onClose()">
              <i class="fas fa-check"></i>
              <span class="choice-label">Fermer</span>
            </button>
          </ng-container>

          <!-- Paiement partiel ou sans points -->
          <ng-container *ngIf="result()?.totalPayable !== 0">
            <p class="payment-question">Comment souhaitez-vous procéder ?</p>
            <div class="payment-choices">
              <button class="choice-btn choice-pay" (click)="payNow()" [disabled]="paying()">
                <ng-container *ngIf="!paying()">
                  <i class="fas fa-credit-card"></i>
                  <span class="choice-label">Payer maintenant</span>
                  <span class="choice-sub">Paiement sécurisé par carte</span>
                </ng-container>
                <span *ngIf="paying()" class="loading-dots">
                  <span></span><span></span><span></span>
                </span>
              </button>
              <button class="choice-btn choice-later" (click)="onClose()" [disabled]="paying()">
                <i class="fas fa-clock"></i>
                <span class="choice-label">Payer plus tard</span>
                <span class="choice-sub">Commande en attente de paiement</span>
              </button>
            </div>
          </ng-container>
        </div>

        <!-- ══ FORMULAIRE ══ -->
        <ng-container *ngIf="step() !== 'success'">

          <!-- Cart summary (multiple items) -->
          <div class="cart-summary" *ngIf="cartMode">
            <div class="cart-summary-header">
              <i class="fas fa-shopping-cart"></i>
              <span>{{ cartItems.length }} article{{ cartItems.length > 1 ? 's' : '' }} dans votre panier</span>
            </div>
            <div class="cart-summary-item" *ngFor="let item of cartItems">
              <span class="csi-name">{{ item.produit.nom }}</span>
              <span class="csi-qty">× {{ item.qty }}</span>
              <span class="csi-price">{{ (item.produit.prix * item.qty) | number:'1.2-2' }} DT</span>
            </div>
          </div>

          <!-- Single product summary -->
          <div class="product-summary" *ngIf="produit && !cartMode">
            <div class="prod-img-wrap">
              <img *ngIf="imageUrl(produit)" [src]="imageUrl(produit)" [alt]="produit.nom"
                   class="prod-img" (error)="onImgError($event)" />
              <span *ngIf="!imageUrl(produit)" class="prod-img-fallback">🐾</span>
            </div>
            <div class="prod-info">
              <span class="prod-cat">{{ produit.categorie?.nom }}</span>
              <h3 class="prod-name">{{ produit.nom }}</h3>
              <div class="prod-price-row">
                <span class="prod-price">{{ produit.prix | number:'1.2-2' }} DT</span>
                <span class="prod-stock" [class.low]="produit.stock < 5">
                  {{ produit.stock > 0 ? produit.stock + ' en stock' : 'Rupture' }}
                </span>
              </div>
            </div>
          </div>

          <div class="form-error" *ngIf="errorMsg()">
            <i class="fas fa-triangle-exclamation"></i> {{ errorMsg() }}
          </div>

          <form class="order-form" (ngSubmit)="submit()" #f="ngForm">
            <h3 class="form-section-title">Informations de livraison</h3>

            <div class="form-row" *ngIf="!cartMode">
              <label>Quantité</label>
              <div class="qty-control">
                <button type="button" class="qty-btn" (click)="decrementQty()">−</button>
                <input type="number" [(ngModel)]="qty" name="qty"
                       min="1" [max]="produit?.stock || 99" class="qty-input" />
                <button type="button" class="qty-btn" (click)="incrementQty()">+</button>
              </div>
            </div>

            <div class="form-row">
              <label for="tel">Téléphone <span class="req">*</span></label>
              <div class="input-wrap">
                <i class="fas fa-phone input-icon"></i>
                <input id="tel" type="tel" [(ngModel)]="form.telephone" name="telephone"
                       placeholder="Ex : 20 123 456" required
                       pattern="[0-9+\\s\\-]{8,15}" class="form-input" />
              </div>
            </div>

            <div class="form-row">
              <label for="addr">Adresse de livraison <span class="req">*</span></label>
              <div class="input-wrap">
                <i class="fas fa-location-dot input-icon input-icon-top"></i>
                <textarea id="addr" [(ngModel)]="form.adresse" name="adresse"
                          placeholder="Rue, ville, code postal…" required
                          rows="3" class="form-input form-textarea"></textarea>
              </div>
            </div>

            <!-- ══ ZONE CODE PROMO ══ -->
            <div class="promo-block">

              <!-- Promo active -->
              <div *ngIf="activePromo()" class="promo-active">
                <i class="fas fa-tag promo-tag-icon"></i>
                <div class="promo-active-info">
                  <span class="promo-active-title">{{ activePromo()!.titre }}</span>
                  <span class="promo-active-sub" *ngIf="activePromo()!.remise_pct">
                    −{{ activePromo()!.remise_pct }}% → −{{ promoDiscount | number:'1.2-2' }} DT
                  </span>
                </div>
                <button type="button" class="promo-remove" (click)="removePromo()" title="Retirer">
                  <i class="fas fa-xmark"></i>
                </button>
              </div>

              <!-- Saisie code -->
              <div *ngIf="!activePromo()" class="promo-input-row">
                <div class="input-wrap" style="flex:1">
                  <i class="fas fa-tag input-icon"></i>
                  <input type="text" [(ngModel)]="promoCode" name="promoCode"
                         placeholder="Code promo" class="form-input"
                         (keydown.enter)="applyPromo(); $event.preventDefault()" />
                </div>
                <button type="button" class="btn-apply-promo"
                        (click)="applyPromo()" [disabled]="promoLoading() || !promoCode.trim()">
                  <span *ngIf="!promoLoading()">Appliquer</span>
                  <span *ngIf="promoLoading()" class="loading-dots"><span></span><span></span><span></span></span>
                </button>
              </div>

              <p *ngIf="promoError()" class="promo-error">
                <i class="fas fa-triangle-exclamation"></i> {{ promoError() }}
              </p>
            </div>

            <!-- ══ ZONE POINTS FIDÉLITÉ ══ -->
            <div class="loyalty-block" *ngIf="myPts() > 0">
              <div class="loy-header">
                <i class="fas fa-star loy-star"></i>
                <span class="loy-title">Utiliser vos points fidélité</span>
                <span class="loy-balance">{{ myPts() | number }} pts disponibles</span>
              </div>

              <div class="loy-slider-row">
                <button type="button" class="pts-step-btn" (click)="ptsToUse = 0">Aucun</button>
                <input type="range" [(ngModel)]="ptsToUse" name="ptsToUse"
                       min="0" [max]="maxPts" step="10" class="pts-range" />
                <button type="button" class="pts-step-btn pts-max" (click)="ptsToUse = maxPts">Max</button>
              </div>

              <div class="loy-info-row">
                <span class="loy-pts-val">{{ ptsToUse | number }} pts</span>
                <span class="loy-arrow">→</span>
                <span class="loy-discount" [class.discount-full]="totalPayable === 0">
                  − {{ discount | number:'1.2-2' }} DT de remise
                </span>
                <span class="loy-free-tag" *ngIf="totalPayable === 0">
                  <i class="fas fa-gift"></i> Gratuit !
                </span>
              </div>
            </div>

            <!-- Total -->
            <div class="total-preview" [class.preview-free]="totalPayable === 0">
              <div class="total-labels">
                <span>Sous-total ({{ cartMode ? totalCartQty : qty }} article{{ (cartMode ? totalCartQty : qty) > 1 ? 's' : '' }})</span>
                <span *ngIf="promoDiscount > 0" class="total-discount-line">
                  Code promo (−{{ activePromo()!.remise_pct }}%)
                </span>
                <span *ngIf="ptsToUse > 0" class="total-discount-line">
                  Remise points ({{ ptsToUse | number }} pts)
                </span>
                <span *ngIf="promoDiscount > 0 || ptsToUse > 0" class="total-payable-label">Total à payer</span>
              </div>
              <div class="total-amounts">
                <span [class.total-crossed]="promoDiscount > 0 || ptsToUse > 0">{{ total | number:'1.2-2' }} DT</span>
                <span *ngIf="promoDiscount > 0" class="total-discount-amt">− {{ promoDiscount | number:'1.2-2' }} DT</span>
                <span *ngIf="ptsToUse > 0" class="total-discount-amt">− {{ discount | number:'1.2-2' }} DT</span>
                <strong *ngIf="promoDiscount > 0 || ptsToUse > 0" [class.total-free-val]="totalPayable === 0">
                  {{ totalPayable === 0 ? 'Gratuit !' : (totalPayable | number:'1.2-2') + ' DT' }}
                </strong>
              </div>
            </div>

            <div class="form-actions">
              <button type="button" class="btn-ghost" (click)="onClose()">Annuler</button>
              <button type="submit" class="btn-primary"
                      [disabled]="!f.valid || loading() || produit?.stock === 0">
                <span *ngIf="!loading()"><i class="fas fa-bag-shopping"></i> Confirmer</span>
                <span *ngIf="loading()" class="loading-dots">
                  <span></span><span></span><span></span>
                </span>
              </button>
            </div>
          </form>
        </ng-container>

      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');
    :host {
      --blue:#1A56DB; --blue-dim:rgba(26,86,219,.08); --blue-bdr:rgba(26,86,219,.2);
      --teal:#0D9488; --teal-dim:rgba(13,148,136,.08);
      --purple:#702582; --purple-dim:rgba(112,37,130,.08); --purple-bdr:rgba(112,37,130,.2);
      --bg:#F8F9FC; --card:#FFFFFF; --card2:#F2F4F9; --line:rgba(15,20,40,.07);
      --t1:#0D0F1A; --t2:#5A5E78; --t3:#9FA3BC;
      font-family:'Plus Jakarta Sans',sans-serif;
    }
    .modal-backdrop {
      position:fixed; inset:0; background:rgba(10,15,30,.48);
      backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
      z-index:1000; display:flex; align-items:center; justify-content:center; padding:20px;
      animation:fadeIn .2s ease;
    }
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    .modal-panel {
      background:var(--card); border:1px solid var(--line); border-radius:20px;
      width:100%; max-width:480px; max-height:90vh; overflow-y:auto;
      padding:28px 30px 30px; position:relative;
      box-shadow:0 24px 80px rgba(0,0,0,.22);
      animation:slideUp .25s cubic-bezier(.4,0,.2,1);
      scrollbar-width:thin; scrollbar-color:var(--line) transparent;
    }
    @keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
    .modal-close {
      position:absolute; top:16px; right:16px; width:30px; height:30px;
      background:var(--card2); border:1px solid var(--line); border-radius:8px;
      color:var(--t3); cursor:pointer; font-size:13px;
      display:flex; align-items:center; justify-content:center; transition:all .2s;
    }
    .modal-close:hover{color:var(--t1);}
    .cart-summary {
      padding:14px; background:var(--bg); border:1px solid var(--line);
      border-radius:12px; margin-bottom:20px;
    }
    .cart-summary-header {
      display:flex; align-items:center; gap:8px;
      font-size:13px; font-weight:700; color:var(--t1);
      margin-bottom:10px; padding-bottom:10px; border-bottom:1px solid var(--line);
    }
    .cart-summary-header i { color:var(--blue); }
    .cart-summary-item {
      display:flex; align-items:center; font-size:12.5px; padding:4px 0;
    }
    .csi-name { flex:1; color:var(--t1); }
    .csi-qty  { color:var(--t3); margin:0 10px; }
    .csi-price { color:var(--blue); font-weight:600; }
    .product-summary {
      display:flex; gap:14px; align-items:flex-start; padding:14px;
      background:var(--bg); border:1px solid var(--line); border-radius:12px; margin-bottom:20px;
    }
    .prod-img-wrap {
      width:68px; height:68px; border-radius:10px; background:var(--card2);
      flex-shrink:0; overflow:hidden; display:flex; align-items:center; justify-content:center;
    }
    .prod-img{width:100%;height:100%;object-fit:cover;}
    .prod-img-fallback{font-size:28px;}
    .prod-cat{font-size:10px;color:var(--t3);font-weight:700;text-transform:uppercase;letter-spacing:.07em;display:block;margin-bottom:4px;}
    .prod-name{font-size:14px;font-weight:600;color:var(--t1);margin:0 0 7px;}
    .prod-price-row{display:flex;align-items:center;gap:10px;}
    .prod-price{font-family:'Playfair Display',serif;font-size:16px;color:var(--blue);}
    .prod-stock{font-size:11px;color:var(--teal);font-weight:600;}
    .prod-stock.low{color:#F59E0B;}
    .form-error {
      display:flex; align-items:center; gap:8px; padding:11px 14px;
      background:rgba(239,68,68,.06); border:1px solid rgba(239,68,68,.2);
      border-radius:10px; color:#DC2626; font-size:13px; margin-bottom:16px;
    }
    .order-form{display:flex;flex-direction:column;}
    .form-section-title {
      font-family:'Playfair Display',serif; font-size:16px; font-weight:500;
      color:var(--t1); margin:0 0 16px; padding-bottom:10px; border-bottom:1px solid var(--line);
    }
    .form-row{margin-bottom:16px;}
    .form-row label{display:block;font-size:11.5px;font-weight:700;color:var(--t2);margin-bottom:6px;text-transform:uppercase;letter-spacing:.06em;}
    .req{color:#EF4444;}
    .qty-control{display:flex;}
    .qty-btn {
      width:38px;height:40px;background:var(--card2);border:1px solid var(--line);
      color:var(--t1);font-size:18px;cursor:pointer;font-weight:300;
      display:flex;align-items:center;justify-content:center;transition:all .15s;
    }
    .qty-btn:first-child{border-radius:10px 0 0 10px;}
    .qty-btn:last-child{border-radius:0 10px 10px 0;}
    .qty-btn:hover{background:var(--blue-dim);color:var(--blue);border-color:var(--blue-bdr);}
    .qty-input {
      width:64px;height:40px;border:1px solid var(--line);border-left:none;border-right:none;
      background:var(--card);color:var(--t1);text-align:center;
      font-size:15px;font-weight:600;font-family:inherit;outline:none;
    }
    .qty-input::-webkit-inner-spin-button{display:none;}
    .input-wrap{position:relative;}
    .input-icon{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--t3);font-size:13px;pointer-events:none;}
    .input-icon-top{top:14px;transform:none;}
    .form-input {
      width:100%;padding:11px 14px 11px 36px;border:1px solid var(--line);border-radius:10px;
      background:var(--bg);color:var(--t1);font-family:inherit;font-size:13.5px;outline:none;
      transition:border-color .2s,box-shadow .2s;
    }
    .form-input:focus{border-color:var(--blue-bdr);box-shadow:0 0 0 3px var(--blue-dim);background:var(--card);}
    .form-textarea{resize:vertical;min-height:76px;}

    /* ── Zone code promo ── */
    .promo-block { margin-bottom:16px; }
    .promo-active {
      display:flex; align-items:center; gap:10px; padding:12px 14px;
      background:rgba(22,163,74,.07); border:1.5px solid rgba(22,163,74,.25);
      border-radius:12px;
    }
    .promo-tag-icon { color:#16A34A; font-size:15px; flex-shrink:0; }
    .promo-active-info { flex:1; display:flex; flex-direction:column; gap:2px; }
    .promo-active-title { font-size:13px; font-weight:700; color:var(--t1); }
    .promo-active-sub { font-size:12px; color:#16A34A; font-weight:600; }
    .promo-remove {
      width:26px; height:26px; border-radius:6px; border:1px solid rgba(22,163,74,.3);
      background:transparent; color:#16A34A; cursor:pointer; font-size:12px;
      display:flex; align-items:center; justify-content:center; transition:all .15s;
    }
    .promo-remove:hover { background:#16A34A; color:#fff; }
    .promo-input-row { display:flex; gap:8px; align-items:stretch; }
    .btn-apply-promo {
      padding:0 16px; background:var(--purple); color:#fff; border:none;
      border-radius:10px; font-size:13px; font-weight:700; cursor:pointer;
      font-family:inherit; white-space:nowrap; transition:background .2s;
      display:flex; align-items:center;
    }
    .btn-apply-promo:hover:not(:disabled) { background:#5a1d6a; }
    .btn-apply-promo:disabled { opacity:.5; cursor:not-allowed; }
    .promo-error {
      margin-top:6px; font-size:12px; color:#DC2626; display:flex; align-items:center; gap:6px;
    }

    /* ── Zone fidélité ── */
    .loyalty-block {
      margin-bottom:16px; padding:16px 18px;
      background:var(--purple-dim); border:1.5px solid var(--purple-bdr);
      border-radius:14px;
    }
    .loy-header {
      display:flex; align-items:center; gap:8px; margin-bottom:14px;
    }
    .loy-star { color:var(--purple); font-size:14px; }
    .loy-title { font-size:13px; font-weight:700; color:var(--t1); flex:1; }
    .loy-balance {
      font-size:12px; font-weight:700; color:var(--purple);
      background:rgba(112,37,130,.12); padding:3px 10px; border-radius:50px;
    }
    .loy-slider-row {
      display:flex; align-items:center; gap:10px; margin-bottom:10px;
    }
    .pts-step-btn {
      font-size:11px; font-weight:700; padding:5px 10px; border-radius:8px;
      border:1.5px solid var(--purple-bdr); background:#fff; color:var(--purple);
      cursor:pointer; white-space:nowrap; font-family:inherit; transition:all .15s;
    }
    .pts-step-btn:hover { background:var(--purple); color:#fff; }
    .pts-max { background:var(--purple); color:#fff; border-color:var(--purple); }
    .pts-max:hover { background:#5a1d6a; }
    .pts-range {
      flex:1; height:4px; cursor:pointer; accent-color:var(--purple);
    }
    .loy-info-row {
      display:flex; align-items:center; gap:8px; flex-wrap:wrap;
    }
    .loy-pts-val { font-size:13px; font-weight:700; color:var(--t1); }
    .loy-arrow { color:var(--t3); font-size:12px; }
    .loy-discount { font-size:13px; font-weight:700; color:#16A34A; }
    .discount-full { color:var(--purple); }
    .loy-free-tag {
      display:inline-flex; align-items:center; gap:5px;
      font-size:12px; font-weight:700; color:var(--purple);
      background:rgba(112,37,130,.12); padding:3px 10px; border-radius:50px;
    }

    /* ── Total preview ── */
    .total-preview {
      display:flex; justify-content:space-between; align-items:flex-start;
      padding:13px 16px; background:var(--blue-dim); border:1px solid var(--blue-bdr);
      border-radius:10px; margin-bottom:18px; font-size:13.5px;
    }
    .preview-free { background:var(--purple-dim); border-color:var(--purple-bdr); }
    .total-labels, .total-amounts {
      display:flex; flex-direction:column; gap:4px;
    }
    .total-amounts { align-items:flex-end; }
    .total-labels span { color:var(--t2); }
    .total-crossed { text-decoration:line-through; color:var(--t3); font-size:12px; }
    .total-discount-line { color:#16A34A; font-size:12px; }
    .total-discount-amt { color:#16A34A; font-size:12px; font-weight:600; }
    .total-payable-label { font-weight:700; color:var(--t1); }
    .total-amounts strong { font-family:'Playfair Display',serif; font-size:17px; color:var(--blue); }
    .total-free-val { color:var(--purple) !important; }

    .form-actions{display:flex;gap:10px;}
    .btn-ghost {
      flex:0 0 auto;padding:12px 20px;background:transparent;border:1px solid var(--line);
      border-radius:50px;color:var(--t2);font-size:13.5px;font-weight:600;
      cursor:pointer;font-family:inherit;transition:all .2s;
    }
    .btn-ghost:hover{color:var(--t1);border-color:var(--t3);}
    .btn-primary {
      flex:1;padding:12px 20px;background:var(--blue);border:none;border-radius:50px;
      color:#fff;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;
      display:flex;align-items:center;justify-content:center;gap:8px;
      transition:all .2s;box-shadow:0 4px 14px rgba(26,86,219,.28);
    }
    .btn-primary:hover:not(:disabled){background:#1648C6;transform:translateY(-1px);}
    .btn-primary:disabled{opacity:.5;cursor:not-allowed;}
    .loading-dots{display:flex;gap:5px;align-items:center;}
    .loading-dots span{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.85);animation:dot .9s ease-in-out infinite;}
    .loading-dots span:nth-child(2){animation-delay:.15s;}
    .loading-dots span:nth-child(3){animation-delay:.3s;}
    @keyframes dot{0%,80%,100%{transform:scale(.7);opacity:.5}40%{transform:scale(1);opacity:1}}

    /* ── Écran succès ── */
    .success-screen{display:flex;flex-direction:column;align-items:center;text-align:center;padding:12px 0 6px;animation:fadeIn .3s ease;}
    .success-icon-wrap{width:78px;height:78px;position:relative;display:flex;align-items:center;justify-content:center;margin-bottom:20px;}
    .success-ring{position:absolute;inset:0;border-radius:50%;background:rgba(13,148,136,.12);border:2px solid rgba(13,148,136,.28);animation:pulse 1.8s ease-out infinite;}
    .success-ring.ring-purple{background:rgba(112,37,130,.12);border-color:rgba(112,37,130,.28);}
    @keyframes pulse{0%{transform:scale(1);opacity:.8}100%{transform:scale(1.4);opacity:0}}
    .success-check{font-size:32px;color:var(--teal);position:relative;z-index:1;}
    .success-check.check-purple{color:var(--purple);}
    .success-title{font-family:'Playfair Display',serif;font-size:23px;font-weight:500;color:var(--t1);margin:0 0 9px;}
    .success-sub{font-size:14px;color:var(--t2);margin:0 0 14px;}

    .pts-used-recap {
      display:flex; align-items:center; gap:8px; margin-bottom:14px;
      padding:9px 16px; background:rgba(112,37,130,.08); border:1px solid rgba(112,37,130,.2);
      border-radius:10px; font-size:13px; color:var(--purple); font-weight:600; width:100%;
    }

    .success-total {
      display:flex;justify-content:space-between;width:100%;
      padding:13px 18px;background:var(--teal-dim);border:1px solid rgba(13,148,136,.18);
      border-radius:12px;margin-bottom:20px;font-size:14px;color:var(--t2);
    }
    .success-total.total-free{background:var(--purple-dim);border-color:rgba(112,37,130,.2);}
    .success-total strong{font-family:'Playfair Display',serif;font-size:17px;color:var(--teal);}
    .success-total.total-free strong{color:var(--purple);}

    .free-msg {
      display:flex; align-items:center; gap:10px; width:100%;
      padding:14px 18px; background:rgba(112,37,130,.07); border:1.5px solid rgba(112,37,130,.2);
      border-radius:12px; margin-bottom:14px;
      font-size:13.5px; font-weight:600; color:var(--purple); text-align:left;
    }
    .free-msg i { font-size:18px; flex-shrink:0; }

    .payment-question{font-size:13px;color:var(--t3);margin:0 0 14px;font-weight:500;}
    .payment-choices{display:flex;flex-direction:column;gap:10px;width:100%;}
    .choice-btn {
      display:flex;flex-direction:column;align-items:flex-start;gap:2px;
      width:100%;padding:14px 18px;border-radius:14px;cursor:pointer;
      font-family:inherit;text-align:left;transition:all .2s;border:1.5px solid transparent;
    }
    .choice-btn:disabled{opacity:.5;cursor:not-allowed;}
    .choice-label{font-size:14px;font-weight:700;display:block;}
    .choice-sub{font-size:11.5px;opacity:.75;display:block;margin-top:1px;}
    .choice-btn i{font-size:18px;margin-bottom:4px;}
    .choice-pay {
      background:linear-gradient(135deg,#1A56DB 0%,#1648C6 100%);color:#fff;
      box-shadow:0 4px 16px rgba(26,86,219,.28);
    }
    .choice-pay:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 24px rgba(26,86,219,.36);}
    .choice-later {
      background:#fff;color:var(--t2);border-color:var(--line);
    }
    .choice-later:hover:not(:disabled){border-color:var(--t3);color:var(--t1);background:var(--bg);}
  `]
})
export class QuickOrderModalComponent implements OnInit {
  @Input()  produit: Produit | null = null;
  @Input()  cartItems: { produit: Produit; qty: number }[] = [];
  @Output() closed = new EventEmitter<OrderResult | null>();

  get cartMode(): boolean { return this.cartItems.length > 0; }

  private svc        = inject(CommandeService);
  private loyaltySvc = inject(LoyaltyService);
  private promoSvc   = inject(PromotionService);

  step        = signal<'form' | 'success'>('form');
  loading     = signal(false);
  paying      = signal(false);
  errorMsg    = signal<string | null>(null);
  result      = signal<OrderResult | null>(null);
  myPts       = signal(0);
  activePromo = signal<ActivePromo | null>(null);
  promoError  = signal<string | null>(null);
  promoLoading = signal(false);

  qty       = 1;
  ptsToUse  = 0;
  promoCode = '';
  form      = { telephone: '', adresse: '' };

  ngOnInit() {
    this.loyaltySvc.getMyLoyalty().subscribe({
      next: d => this.myPts.set(d.points),
      error: () => {}
    });
    const stored = localStorage.getItem('active_promo');
    if (stored) {
      try { this.activePromo.set(JSON.parse(stored)); } catch { /* ignore */ }
    }
  }

  get totalCartQty(): number {
    return this.cartItems.reduce((sum, i) => sum + i.qty, 0);
  }

  get total(): number {
    if (this.cartMode) {
      return this.cartItems.reduce((sum, i) => sum + Number(i.produit.prix) * i.qty, 0);
    }
    return (Number(this.produit?.prix) || 0) * this.qty;
  }
  get promoDiscount(): number {
    const p = this.activePromo();
    if (!p || !p.remise_pct) return 0;
    return Math.round(this.total * p.remise_pct) / 100;
  }
  get maxPts(): number       { return Math.min(this.myPts(), Math.floor(Math.max(0, this.total - this.promoDiscount) * 10)); }
  get discount(): number     { return this.ptsToUse / 10; }
  get totalPayable(): number { return Math.max(0, this.total - this.promoDiscount - this.discount); }

  applyPromo() {
    const code = this.promoCode.trim();
    if (!code) return;
    this.promoLoading.set(true);
    this.promoError.set(null);
    this.promoSvc.validate(code).subscribe({
      next: res => {
        this.promoLoading.set(false);
        if (res.valid) {
          this.activePromo.set({ code: res.code_promo!, remise_pct: res.remise_pct ?? null, titre: res.titre! });
          localStorage.setItem('active_promo', JSON.stringify(this.activePromo()));
          this.promoCode = '';
          this.ptsToUse = Math.min(this.ptsToUse, this.maxPts);
        } else {
          this.promoError.set(res.message || 'Code invalide ou expiré');
        }
      },
      error: () => {
        this.promoLoading.set(false);
        this.promoError.set('Code invalide ou expiré');
      }
    });
  }

  removePromo() {
    this.activePromo.set(null);
    localStorage.removeItem('active_promo');
    this.ptsToUse = Math.min(this.ptsToUse, this.maxPts);
  }

  decrementQty() {
    if (this.qty > 1) { this.qty--; this.ptsToUse = Math.min(this.ptsToUse, this.maxPts); }
  }
  incrementQty() {
    if (this.qty < (this.produit?.stock || 99)) this.qty++;
  }

  submit() {
    if (!this.cartMode && !this.produit) return;
    this.loading.set(true);
    this.errorMsg.set(null);

    const lignes = this.cartMode
      ? this.cartItems.map(i => ({ produit: i.produit.id, quantite: i.qty, prix_unitaire: Number(i.produit.prix) }))
      : [{ produit: this.produit!.id, quantite: this.qty, prix_unitaire: Number(this.produit!.prix) }];

    const payload: CommandePayload = {
      adresse_livraison: this.form.adresse,
      numero_telephone:  this.form.telephone,
      lignes,
      points_used: this.ptsToUse > 0 ? this.ptsToUse : undefined,
      code_promo:  this.activePromo()?.code || undefined,
    };

    this.svc.passerCommande(payload).subscribe({
      next: (cmd) => {
        const tp = cmd.total_payable != null ? Number(cmd.total_payable) : Number(cmd.total_ht);
        this.result.set({
          commandeId:   cmd.id,
          total:        Number(cmd.total_ht),
          totalPayable: tp,
          ptsUsed:      cmd.points_utilises || 0,
        });
        localStorage.removeItem('active_promo');
        this.step.set('success');
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.detail || err?.error?.non_field_errors?.[0] || 'Erreur lors de la commande.');
        this.loading.set(false);
      }
    });
  }

  payNow() {
    const id = this.result()?.commandeId;
    if (!id) return;
    this.paying.set(true);
    this.svc.repayCommande(id).subscribe({
      next: ({ checkout_url }) => { window.location.href = checkout_url; },
      error: () => {
        this.paying.set(false);
        this.errorMsg.set('Impossible de lancer le paiement. Réessayez depuis Mes commandes.');
        this.step.set('form');
      }
    });
  }

  onClose() { this.closed.emit(this.result()); }

  imageUrl(p: Produit): string {
    if (!p.image) return '';
    return p.image.startsWith('http') ? p.image : `http://127.0.0.1:8000${p.image}`;
  }
  onImgError(e: Event) { (e.target as HTMLImageElement).style.display = 'none'; }
}
