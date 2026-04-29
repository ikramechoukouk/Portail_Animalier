import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const BASE = 'http://127.0.0.1:8000/api/loyalty';

export interface TierMeta {
  code:     string;
  label:    string;
  icon:     string;
  color:    string;
  min:      number;
  max:      number | null;
  discount: number;
  current:  boolean;
}

export interface LoyaltyTransaction {
  id:          number;
  points:      number;
  type:        'EARNED' | 'REDEEMED' | 'BONUS';
  description: string;
  commande_id: number | null;
  created_at:  string;
}

export interface LoyaltyData {
  points:         number;
  total_earned:   number;
  tier:           string;
  tier_meta:      TierMeta;
  next_tier_meta: TierMeta | null;
  progress_pct:   number;
  pts_to_next:    number;
  transactions:   LoyaltyTransaction[];
  all_tiers:      TierMeta[];
}

@Injectable({ providedIn: 'root' })
export class LoyaltyService {
  private http = inject(HttpClient);

  getMyLoyalty(): Observable<LoyaltyData> {
    return this.http.get<LoyaltyData>(`${BASE}/me/`);
  }
}
