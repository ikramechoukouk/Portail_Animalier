// commande.service.ts — version complète et cohérente
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const BASE = 'http://127.0.0.1:8000/api';

// ─── Types ────────────────────────────────────────────────────
export interface LigneCommande {
  produit:       number;
  quantite:      number;
  prix_unitaire: number;
}

export interface Commande {
  id:                number;
  date_creation:     string;
  statut:            'EN_ATTENTE' | 'PAIEMENT_CONFIRME' | 'EN_PREPARATION' | 'EXPEDIEE' | 'LIVREE' | 'ANNULEE';
  total_ht:          number;
  total_payable:     number;
  points_utilises:   number;
  adresse_livraison: string;
  numero_telephone:  string;
  nb_produits:       number;
  lignes:            { produit: number; quantite: number; prix_unitaire?: number }[];
}

// Utilisé dans order-form ET quick-order-modal
export interface CommandePayload {
  lignes:            { produit: number; quantite: number; prix_unitaire: number }[];
  adresse_livraison: string;
  numero_telephone:  string;
  points_used?:      number;
  code_promo?:       string;
}

export interface CommandeAdmin {
  id:                number;
  client_nom:        string;
  date_creation:     string;
  statut:            string;
  total_ht:          number;
  nb_produits:       number;
  adresse_livraison: string;
  numero_telephone:  string;
}

export interface PromoInfo {
  id:          number;
  titre:       string;
  type_remise: 'PERCENT' | 'FIXED';
  valeur:      number;
  badge:       string;
  remise:      number;
  prix_promo:  number;
}

export interface Produit {
  id:          number;
  nom:         string;
  prix:        number;
  stock:       number;
  description: string;
  image:       string | null;
  poids:       string;
  marque:      string;
  created_at:  string;
  promo_info:  PromoInfo | null;
  categorie: {
    id:          number;
    nom:         string;
    animal_type: { id: number; nom: string; emoji: string };
    image:       string | null;
  };
}

// ─── Service ─────────────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class CommandeService {
  private http = inject(HttpClient);

  // ── Catalogue (public) ───────────────────────────────────
  getCatalogue(): Observable<Produit[]> {
    return this.http.get<Produit[]>(`${BASE}/products/catalogue/`);
  }

  getProduit(id: number): Observable<Produit> {
    return this.http.get<Produit>(`${BASE}/products/detail/${id}/`);
  }

  // ── Commandes client (authentifié) ──────────────────────────
  getMesCommandes(): Observable<Commande[]> {
    return this.http.get<Commande[]>(`${BASE}/products/client/commandes/`);
  }

  getCommande(id: number): Observable<Commande> {
    return this.http.get<Commande>(`${BASE}/products/client/commandes/${id}/`);
  }

  creerCommande(data: CommandePayload): Observable<Commande> {
    return this.http.post<Commande>(`${BASE}/products/client/commandes/`, data);
  }

  passerCommande(data: CommandePayload): Observable<Commande> {
    return this.creerCommande(data);
  }

  annulerCommande(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/products/client/commandes/${id}/`);
  }

  // ── Stripe ──────────────────────────────────────────────────
  createStripeSession(payload: {
    items: { produit_id: number; quantite: number }[];
    telephone: string;
    adresse: string;
  }): Observable<{ success: boolean; commande_id: number; checkout_url: string }> {
    return this.http.post<{ success: boolean; commande_id: number; checkout_url: string }>(
      `${BASE}/products/stripe/create-session/`, payload
    );
  }

  getSessionStatus(sessionId: string): Observable<{
    status: string;
    payment_status: string;
    customer_email: string | null;
  }> {
    return this.http.get<{ status: string; payment_status: string; customer_email: string | null }>(
      `${BASE}/products/session-status/?session_id=${sessionId}`
    );
  }

  // ── Recommandations ──────────────────────────────────────────
  getRecommendations(): Observable<{ reason: string; products: Produit[] }> {
    return this.http.get<{ reason: string; products: Produit[] }>(
      `${BASE}/products/recommendations/`
    );
  }

  // ── Favoris ─────────────────────────────────────────────────
  getFavorites(): Observable<Produit[]> {
    return this.http.get<Produit[]>(`${BASE}/products/favorites/`);
  }

  addFavorite(id: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${BASE}/products/${id}/favorite/`, {});
  }

  removeFavorite(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${BASE}/products/${id}/favorite/`);
  }

  repayCommande(id: number): Observable<{ checkout_url: string }> {
    return this.http.post<{ checkout_url: string }>(
      `${BASE}/products/client/commandes/${id}/repay/`, {}
    );
  }

  // ── Commandes admin (vendeur) ────────────────────────────────
  getToutesCommandes(): Observable<CommandeAdmin[]> {
    return this.http.get<CommandeAdmin[]>(`${BASE}/products/admin/commandes/`);
  }

  updateStatutCommande(id: number, statut: string): Observable<CommandeAdmin> {
    return this.http.patch<CommandeAdmin>(`${BASE}/products/admin/commandes/${id}/`, { statut });
  }
}
