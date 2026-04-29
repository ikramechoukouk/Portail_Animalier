import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const BASE = 'http://127.0.0.1:8000/api/promotions';

export interface Promotion {
  id:               number;
  titre:            string;
  description:      string;
  type_remise:      'PERCENT' | 'FIXED';
  valeur:           number;
  remise_pct:       number | null;
  code_promo:       string;
  date_debut:       string;
  date_fin:         string;
  image:            string | null;
  emails_envoyes:   boolean;
  created_at:       string;
  badge:            string;
  is_active:        boolean;
  produits_ids:     number[];
  categorie_id:     number | null;
  quantite_limitee: boolean;
  quantite_max:     number | null;
}

export interface CreatePromoResponse extends Omit<Promotion, 'emails_envoyes'> {
  emails_envoyes: number;
}

@Injectable({ providedIn: 'root' })
export class PromotionService {
  private http = inject(HttpClient);

  getAll(): Observable<Promotion[]> {
    return this.http.get<Promotion[]>(`${BASE}/`);
  }

  create(data: FormData): Observable<CreatePromoResponse> {
    return this.http.post<CreatePromoResponse>(`${BASE}/create/`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${BASE}/${id}/delete/`);
  }

  validate(code: string): Observable<{
    valid: boolean;
    id?: number;
    titre?: string;
    remise_pct?: number | null;
    code_promo?: string;
    message?: string;
  }> {
    return this.http.get<any>(`${BASE}/validate/?code=${encodeURIComponent(code)}`);
  }
}
