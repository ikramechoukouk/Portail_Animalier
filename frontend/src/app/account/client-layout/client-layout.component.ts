// client-layout.component.ts
import { Component, OnInit, signal, inject, PLATFORM_ID } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { QuickOrderModalComponent, OrderResult } from '../quick-order-modal/quick-order-modal.component';
import { Produit } from '../../core/services/commande.service';

interface CartDisplayItem {
  name:  string;
  image: string;
  qty:   number;
  price: number;
}

@Component({
  selector: 'app-client-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, QuickOrderModalComponent],
  template: `
    <div class="client-shell" [class.sidebar-collapsed]="sidebarCollapsed()">

      <!-- ══════════ SIDEBAR ══════════ -->
      <aside class="sidebar">

        <div class="sidebar-header">
          <div class="brand">
            <div class="brand-icon"><i class="fas fa-paw"></i></div>
            <span class="brand-name">PetWorld</span>
          </div>
          <button class="collapse-btn" (click)="toggleSidebar()"
                  [title]="sidebarCollapsed() ? 'Ouvrir' : 'Réduire'">
            <i class="fas"
               [class.fa-chevron-left]="!sidebarCollapsed()"
               [class.fa-chevron-right]="sidebarCollapsed()"></i>
          </button>
        </div>

        <!-- User card -->
        <div class="user-card">
          <div class="avatar">
            <img [src]="user.avatar" [alt]="user.name"
                 onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=U'" />
            <span class="status-dot"></span>
          </div>
          <div class="user-info">
            <p class="user-name">{{ user.name }}</p>
            <span class="tier-badge"><i class="fas fa-award"></i> {{ user.tier }}</span>
          </div>
        </div>

        <!-- Nav -->
        <nav class="sidebar-nav">

          <div class="nav-section">
            <span class="nav-label">Espace Client</span>
            <a routerLink="dashboard" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-boxes-stacked"></i></span>
              <span class="nav-text">Liste des produits</span>
            </a>
            <a routerLink="orders" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-box-open"></i></span>
              <span class="nav-text">Mes Commandes</span>
              <span class="badge" *ngIf="pendingOrders > 0">{{ pendingOrders }}</span>
            </a>
            <a routerLink="invoices" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-file-invoice"></i></span>
              <span class="nav-text">Factures</span>
            </a>
          </div>

          <div class="nav-section">
            <span class="nav-label">Boutique</span>
            <a routerLink="/shop" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-store"></i></span>
              <span class="nav-text">Catalogue</span>
            </a>
            <a routerLink="/shop/adoption" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-heart"></i></span>
              <span class="nav-text">Adoption</span>
            </a>
            <a routerLink="my-adoptions" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-bullhorn"></i></span>
              <span class="nav-text">Mes Annonces</span>
            </a>
            <a routerLink="favorites" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-bookmark"></i></span>
              <span class="nav-text">Mes Favoris</span>
            </a>
          </div>

          <div class="nav-section">
            <span class="nav-label">Compte</span>
            <a routerLink="feedback" routerLinkActive="active" class="nav-item nav-item-feedback">
              <span class="nav-icon"><i class="fas fa-star"></i></span>
              <span class="nav-text">Votre avis</span>
            </a>
            <a routerLink="profile" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-user-circle"></i></span>
              <span class="nav-text">Mon Profil</span>
            </a>
            <a routerLink="addresses" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-location-dot"></i></span>
              <span class="nav-text">Mes Adresses</span>
            </a>
            <a routerLink="loyalty" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-star"></i></span>
              <span class="nav-text">Points Fidélité</span>
            </a>
           
            <a routerLink="settings" routerLinkActive="active" class="nav-item">
              <span class="nav-icon"><i class="fas fa-gear"></i></span>
              <span class="nav-text">Paramètres</span>
            </a>
          </div>

        </nav>

        <div class="sidebar-footer">
          <button class="logout-btn" (click)="logout()">
            <i class="fas fa-right-from-bracket"></i>
            <span class="nav-text">Déconnexion</span>
          </button>
        </div>
      </aside>

      <!-- ══════════ MAIN ══════════ -->
      <main class="main-content">

        <header class="topbar">
          <div class="topbar-left">
            <button class="mobile-menu-btn" (click)="toggleSidebar()">
              <i class="fas fa-bars"></i>
            </button>
            <div class="breadcrumb">
              <span class="bc-home">PetWorld</span>
              <span class="bc-sep"><i class="fas fa-chevron-right"></i></span>
              <span class="bc-current">Espace Client</span>
            </div>
          </div>

          <div class="topbar-right">
            <div class="search-bar">
              <i class="fas fa-magnifying-glass search-icon"></i>
              <input type="text" placeholder="Rechercher produits, commandes…" />
            </div>

            <!-- Panier avec dropdown -->
            <div class="cart-wrapper">
              <button class="icon-btn" (click)="toggleCart()" title="Panier">
                <i class="fas fa-cart-shopping"></i>
                <span class="cart-count" *ngIf="cartCount > 0">{{ cartCount }}</span>
              </button>

              <!-- Dropdown panier -->
              <div class="cart-dropdown" *ngIf="cartOpen()">

                <!-- ✅ Header with close button -->
                <div class="cart-dropdown-header">
                  <span class="cart-title">
                    <i class="fas fa-cart-shopping"></i> Mon Panier
                  </span>
                  <div class="cart-header-right">
                    <span class="cart-total-items">
                      {{ cartCount }} article{{ cartCount > 1 ? 's' : '' }}
                    </span>
                    <!-- ✅ Close (X) button -->
                    <button class="cart-close-btn"
                            (click)="$event.stopPropagation(); cartOpen.set(false)"
                            title="Fermer le panier">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                </div>

                <!-- Panier vide -->
                <div class="cart-empty-msg" *ngIf="cartItems.length === 0">
                  <i class="fas fa-shopping-bag"></i>
                  <p>Votre panier est vide</p>
                  <a routerLink="/shop" (click)="cartOpen.set(false)" class="cart-btn-shop">
                    <i class="fas fa-store"></i> Aller à la boutique
                  </a>
                </div>

                <div class="cart-items-list" *ngIf="cartItems.length > 0">
                  <div class="cart-item" *ngFor="let item of cartItems">
                    <div class="cart-item-img">
                      <img *ngIf="item.image" [src]="item.image" [alt]="item.name" />
                      <i class="fas fa-image" *ngIf="!item.image"></i>
                    </div>
                    <div class="cart-item-info">
                      <p class="cart-item-name">{{ item.name }}</p>
                      <p class="cart-item-meta">× {{ item.qty }} &nbsp;·&nbsp; {{ item.price | number:'1.2-2' }} TND</p>
                    </div>
                    <span class="cart-item-total">{{ item.qty * item.price | number:'1.2-2' }} TND</span>
                  </div>
                </div>

                <div class="cart-dropdown-footer" *ngIf="cartItems.length > 0">
                  <div class="cart-subtotal">
                    <span>Total</span>
                    <strong>{{ cartSubtotal | number:'1.2-2' }} TND</strong>
                  </div>
                  <button class="cart-btn-full" (click)="goToCart()">
                    <i class="fas fa-credit-card"></i> Commander
                  </button>
                </div>
              </div>
            </div>

            <div class="topbar-avatar" (click)="toggleUserMenu()" title="{{ user.name }}">
              <img [src]="user.avatar" [alt]="user.name"
                   onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=U'" />
            </div>
          </div>
        </header>

        <div class="page-content">
          <router-outlet />
        </div>
      </main>

      <!-- Mobile overlay -->
      <div class="mobile-overlay" *ngIf="mobileOpen()" (click)="toggleSidebar()"></div>
    </div>

    <!-- Checkout Modal (panier topbar) -->
    <app-quick-order-modal
      *ngIf="showCheckoutModal()"
      [cartItems]="rawCartItems"
      (closed)="onCheckoutModalClosed($event)">
    </app-quick-order-modal>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

    :host {
      --purple:       #702582;
      --purple-dark:  #5a1d6a;
      --purple-dim:   rgba(112, 37, 130, 0.07);
      --purple-bdr:   rgba(112, 37, 130, 0.18);
      --purple-hover: rgba(112, 37, 130, 0.13);

      --bg:    #F8F9FC;
      --side:  #FFFFFF;
      --card:  #FFFFFF;
      --card2: #F2F4F9;
      --line:  rgba(15, 20, 40, 0.07);

      --t1: #0D0F1A;
      --t2: #5A5E78;
      --t3: #9FA3BC;

      --sw:  262px;
      --swc: 72px;
      --th:  64px;

      display: block;
      height: 100vh;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    .client-shell {
      display: flex; height: 100vh;
      background: var(--bg); color: var(--t1); overflow: hidden;
    }

    /* ══ SIDEBAR ══ */
    .sidebar {
      width: var(--sw); background: var(--side);
      border-right: 1px solid var(--line);
      display: flex; flex-direction: column;
      transition: width .26s cubic-bezier(.4,0,.2,1);
      overflow: hidden; flex-shrink: 0;
      position: relative; z-index: 200;
      box-shadow: 1px 0 12px rgba(0,0,0,.04);
    }
    .client-shell.sidebar-collapsed .sidebar { width: var(--swc); }

    .sidebar-header {
      height: var(--th); padding: 0 18px;
      display: flex; align-items: center; justify-content: space-between;
      border-bottom: 1px solid var(--line); flex-shrink: 0;
    }
    .brand { display: flex; align-items: center; gap: 11px; overflow: hidden; min-width: 0; }
    .brand-icon {
      width: 36px; height: 36px;
      background: var(--purple-dim); border: 1.5px solid var(--purple-bdr);
      border-radius: 10px; display: flex; align-items: center; justify-content: center;
      color: var(--purple); font-size: 16px; flex-shrink: 0;
    }
    .brand-name {
      font-family: 'Playfair Display', serif;
      font-size: 18px; font-weight: 600; color: var(--t1);
      white-space: nowrap; overflow: hidden;
      transition: opacity .2s, width .2s; letter-spacing: -.01em;
    }
    .client-shell.sidebar-collapsed .brand-name { opacity: 0; width: 0; }

    .collapse-btn {
      width: 26px; height: 26px;
      background: var(--card2); border: 1px solid var(--line);
      border-radius: 7px; color: var(--t3); font-size: 10px;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; transition: all .2s;
    }
    .collapse-btn:hover { color: var(--purple); border-color: var(--purple-bdr); background: var(--purple-dim); }

    .user-card {
      padding: 14px 18px; display: flex; align-items: center; gap: 12px;
      border-bottom: 1px solid var(--line); background: var(--purple-dim);
      flex-shrink: 0; overflow: hidden;
    }
    .avatar { position: relative; flex-shrink: 0; }
    .avatar img {
      width: 38px; height: 38px; border-radius: 50%;
      border: 2px solid rgba(112, 37, 130, 0.3);
      object-fit: cover; display: block;
    }
    .status-dot {
      position: absolute; bottom: 1px; right: 1px;
      width: 9px; height: 9px; background: #22C55E;
      border: 2px solid var(--side); border-radius: 50%;
    }
    .user-info { overflow: hidden; min-width: 0; }
    .user-name { font-size: 13.5px; font-weight: 600; color: var(--t1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tier-badge {
      display: inline-flex; align-items: center; gap: 4px;
      background: linear-gradient(135deg, var(--purple), #9b3dbe);
      color: #fff; font-size: 9.5px; font-weight: 600;
      padding: 2px 9px; border-radius: 50px;
      text-transform: uppercase; letter-spacing: .05em; margin-top: 3px;
    }
    .client-shell.sidebar-collapsed .user-info { display: none; }

    .sidebar-nav { flex: 1; overflow-y: auto; padding: 12px 0; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
    .nav-section { padding: 4px 0 6px; }
    .nav-label {
      font-size: 9px; font-weight: 700; color: var(--t3);
      text-transform: uppercase; letter-spacing: .15em; padding: 8px 22px 4px; display: block;
    }
    .client-shell.sidebar-collapsed .nav-label { display: none; }

    .nav-item {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 14px; margin: 2px 10px;
      border-radius: 11px; color: var(--t2);
      text-decoration: none; font-size: 13.5px; font-weight: 500;
      transition: all .18s; position: relative; cursor: pointer;
      border: 1px solid transparent;
    }
    .nav-item:hover { background: var(--purple-dim); color: var(--purple); border-color: var(--purple-bdr); }
    .nav-item:hover .nav-icon i { color: var(--purple); }
    .nav-item.active { background: var(--purple-dim); color: var(--purple); border-color: var(--purple-bdr); font-weight: 600; }
    .nav-item.active::before {
      content: ''; position: absolute; left: -10px; top: 50%; transform: translateY(-50%);
      width: 3px; height: 22px; background: var(--purple); border-radius: 0 3px 3px 0;
    }
    .nav-item.active .nav-icon i { color: var(--purple); }

    .nav-icon { width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 14px; }
    .nav-icon i { color: var(--t3); transition: color .18s; }
    .nav-text { flex: 1; white-space: nowrap; }
    .client-shell.sidebar-collapsed .nav-text { display: none; }

    .badge {
      margin-left: auto; background: var(--purple); color: #fff;
      font-size: 10px; font-weight: 700; padding: 1px 7px;
      border-radius: 50px; min-width: 20px; text-align: center;
    }
    .client-shell.sidebar-collapsed .badge { display: none; }

    .sidebar-footer { padding: 14px 12px; border-top: 1px solid var(--line); flex-shrink: 0; }
    .logout-btn {
      width: 100%; display: flex; align-items: center; gap: 10px;
      padding: 10px 14px; border-radius: 11px;
      background: transparent; border: 1px solid var(--line);
      color: var(--t2); font-size: 13.5px; font-weight: 500;
      cursor: pointer; transition: all .2s; font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .logout-btn i { font-size: 14px; color: var(--t3); transition: color .2s; }
    .logout-btn:hover { background: rgba(239,68,68,.06); border-color: rgba(239,68,68,.22); color: #DC2626; }
    .logout-btn:hover i { color: #DC2626; }

    
    /* ══ MAIN ══ */
    .main-content { flex: 1; display: flex; flex-direction: column; overflow: hidden; min-width: 0; }

    .topbar {
      height: var(--th); background: var(--side);
      border-bottom: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 28px; gap: 16px; flex-shrink: 0;
      box-shadow: 0 1px 6px rgba(0,0,0,.04);
    }
    .topbar-left { display: flex; align-items: center; gap: 16px; }
    .mobile-menu-btn {
      display: none; background: var(--card2); border: 1px solid var(--line);
      color: var(--t1); width: 36px; height: 36px;
      border-radius: 9px; font-size: 14px; cursor: pointer;
      align-items: center; justify-content: center;
    }
    .breadcrumb { display: flex; align-items: center; gap: 8px; font-size: 13px; }
    .bc-home { color: var(--t3); font-weight: 500; }
    .bc-sep  { color: var(--t3); font-size: 9px; }
    .bc-current { color: var(--t1); font-weight: 600; }

    .topbar-right { display: flex; align-items: center; gap: 10px; }
    .search-bar {
      display: flex; align-items: center; gap: 9px;
      background: var(--bg); border: 1px solid var(--line);
      border-radius: 10px; padding: 8px 14px;
      transition: border-color .2s, box-shadow .2s;
    }
    .search-bar:focus-within { border-color: var(--purple-bdr); box-shadow: 0 0 0 3px var(--purple-dim); }
    .search-icon { color: var(--t3); font-size: 13px; }
    .search-bar input {
      background: none; border: none; color: var(--t1);
      font-size: 13px; font-family: 'Plus Jakarta Sans', sans-serif;
      outline: none; width: 210px;
    }
    .search-bar input::placeholder { color: var(--t3); }

    .icon-btn {
      position: relative; background: var(--bg); border: 1px solid var(--line);
      color: var(--t2); width: 38px; height: 38px;
      border-radius: 10px; cursor: pointer; font-size: 14px;
      display: flex; align-items: center; justify-content: center; transition: all .2s;
    }
    .icon-btn:hover { border-color: var(--purple-bdr); color: var(--purple); background: var(--purple-dim); box-shadow: 0 0 0 3px var(--purple-dim); }

    .cart-count {
      position: absolute; top: -5px; right: -5px;
      background: var(--purple); color: #fff;
      font-size: 9px; font-weight: 700; width: 17px; height: 17px;
      border-radius: 50%; display: flex; align-items: center; justify-content: center;
      border: 1.5px solid var(--side);
    }
    .topbar-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      border: 2px solid var(--line); overflow: hidden; cursor: pointer; transition: border-color .2s;
    }
    .topbar-avatar:hover { border-color: var(--purple); box-shadow: 0 0 0 3px var(--purple-dim); }
    .topbar-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }

    /* ══ Cart Dropdown ══ */
    .cart-wrapper { position: relative; }

    .cart-dropdown {
      position: absolute; top: calc(100% + 10px); right: 0;
      width: 420px; background: var(--side);
      border: 1px solid var(--line); border-radius: 16px;
      box-shadow: 0 8px 32px rgba(112, 37, 130, 0.12), 0 2px 8px rgba(0,0,0,.06);
      z-index: 500; overflow: hidden;
      animation: dropIn .18s cubic-bezier(.4,0,.2,1);
    }
    @keyframes dropIn {
      from { opacity: 0; transform: translateY(-6px) scale(.98); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* ✅ Header row: title | [badge + close] */
    .cart-dropdown-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 14px 12px 16px;
      border-bottom: 1px solid var(--line);
      background: var(--purple-dim);
    }
    .cart-title {
      font-size: 13.5px; font-weight: 700; color: var(--purple);
      display: flex; align-items: center; gap: 7px;
    }
    .cart-header-right {
      display: flex; align-items: center; gap: 8px;
    }
    .cart-total-items {
      font-size: 11px; font-weight: 600; color: var(--t3);
      background: var(--card2); padding: 2px 9px;
      border-radius: 50px; border: 1px solid var(--line);
    }

    /* ✅ Close button */
    .cart-close-btn {
      width: 26px; height: 26px;
      background: rgba(15,20,40,.06);
      border: 1px solid var(--line);
      border-radius: 7px;
      color: var(--t3); font-size: 12px;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: all .18s;
      flex-shrink: 0; padding: 0;
    }
    .cart-close-btn:hover {
      background: rgba(239,68,68,.08);
      border-color: rgba(239,68,68,.3);
      color: #DC2626;
    }

    .cart-items-list {
      max-height: 360px; overflow-y: auto;
      scrollbar-width: thin; scrollbar-color: var(--line) transparent;
      padding: 8px 0;
    }
    .cart-item {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 16px; transition: background .15s;
    }
    .cart-item:hover { background: var(--purple-dim); }
    .cart-item-img {
      width: 44px; height: 44px; border-radius: 10px;
      overflow: hidden; flex-shrink: 0;
      border: 1px solid var(--line); background: var(--card2);
    }
    .cart-item-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cart-item-info { flex: 1; min-width: 0; }
    .cart-item-name { font-size: 13px; font-weight: 600; color: var(--t1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cart-item-meta { font-size: 11.5px; color: var(--t3); margin-top: 2px; }
    .cart-item-total { font-size: 13px; font-weight: 700; color: var(--purple); white-space: nowrap; flex-shrink: 0; }

    .cart-dropdown-footer { padding: 12px 16px; border-top: 1px solid var(--line); background: var(--card2); }
    .cart-subtotal {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 13px; color: var(--t2); margin-bottom: 10px;
    }
    .cart-subtotal strong { color: var(--t1); font-size: 15px; font-weight: 700; }

    .cart-empty-msg {
      display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding: 28px 16px; color: var(--t3); text-align: center;
    }
    .cart-empty-msg i { font-size: 2.5rem; opacity: .4; }
    .cart-empty-msg p { font-size: 13px; font-weight: 500; }

    .cart-btn-shop {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 18px; border-radius: 10px;
      background: var(--purple-dim); color: var(--purple);
      border: 1px solid var(--purple-bdr);
      font-size: 12.5px; font-weight: 600;
      text-decoration: none; cursor: pointer; transition: all .2s;
    }
    .cart-btn-shop:hover { background: var(--purple); color: #fff; }

    .cart-btn-full {
      width: 100%; padding: 10px 16px;
      background: var(--purple); color: #fff;
      border: none; border-radius: 10px;
      font-size: 13.5px; font-weight: 600; font-family: 'Plus Jakarta Sans', sans-serif;
      cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;
      transition: background .2s, transform .1s;
    }
    .cart-btn-full:hover { background: var(--purple-dark); transform: translateY(-1px); }

    .page-content { flex: 1; overflow-y: auto; }

    .mobile-overlay {
      display: none; position: fixed; inset: 0;
      background: rgba(13,15,26,.3); z-index: 199; backdrop-filter: blur(2px);
    }

    @media (max-width: 768px) {
      .sidebar { position: fixed; height: 100%; left: calc(-1 * var(--sw)); transition: left .26s cubic-bezier(.4,0,.2,1), width .26s; }
      .client-shell.sidebar-collapsed .sidebar { left: 0; width: var(--sw); }
      .mobile-menu-btn { display: flex; }
      .mobile-overlay  { display: block; }
      .search-bar      { display: none; }
      .topbar          { padding: 0 16px; }
      .cart-dropdown   { width: 340px; right: -10px; }
    }
  `]
})
export class ClientLayoutComponent implements OnInit {
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);
  private auth = inject(AuthService);

  sidebarCollapsed    = signal(false);
  mobileOpen          = signal(false);
  cartOpen            = signal(false);
  showCheckoutModal   = signal(false);

  user = {
    name: 'Client',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=PetWorld',
    tier: 'Gold Member'
  };

  pendingOrders = 0;
  notifications = 2;
  cartItems: CartDisplayItem[] = [];
  rawCartItems: { produit: Produit; qty: number }[] = [];

  get cartCount(): number  { return this.cartItems.reduce((s, i) => s + i.qty, 0); }
  get cartSubtotal(): number { return this.cartItems.reduce((s, i) => s + i.qty * i.price, 0); }

  private loadCart(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      const raw = localStorage.getItem('petworld_cart');
      if (!raw) { this.cartItems = []; this.rawCartItems = []; return; }
      const items: { produit: any; qty: number }[] = JSON.parse(raw);
      this.rawCartItems = items as { produit: Produit; qty: number }[];
      this.cartItems = items.map(item => {
        const img: string = item.produit?.image ?? '';
        return {
          name : item.produit?.nom  ?? '—',
          image: img.startsWith('http') ? img : (img ? `http://127.0.0.1:8000${img}` : ''),
          qty  : item.qty,
          price: Number(item.produit?.prix ?? 0)
        };
      });
    } catch { this.cartItems = []; this.rawCartItems = []; }
  }

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const name = localStorage.getItem('username');
      if (name) this.user = { ...this.user, name };
      window.addEventListener('storage', (e) => {
        if (e.key === 'petworld_cart') this.loadCart();
      });
    }
    this.loadCart();
  }

  toggleSidebar() {
    this.sidebarCollapsed.update(v => !v);
    this.mobileOpen.update(v => !v);
  }

  toggleCart() {
    if (!this.cartOpen()) this.loadCart();
    this.cartOpen.update(v => !v);
  }

  goToCart() {
    this.cartOpen.set(false);
    this.loadCart();
    this.showCheckoutModal.set(true);
  }

  onCheckoutModalClosed(result: OrderResult | null) {
    this.showCheckoutModal.set(false);
    if (result) {
      this.cartItems = [];
      this.rawCartItems = [];
      localStorage.removeItem('petworld_cart');
      localStorage.removeItem('petworld_checkout_cart');
      window.dispatchEvent(new StorageEvent('storage', { key: 'petworld_cart' }));
    }
  }

  toggleUserMenu() { this.router.navigate(['/account/profile']); }
  logout() { this.auth.logout(); }
}