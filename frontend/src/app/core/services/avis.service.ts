import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Avis {
  id:          number;
  nom:         string;
  note:        number;
  commentaire: string;
  created_at:  string;
}

export interface AvisStats {
  moyenne:      number;
  total:        number;
  distribution: Record<string, number>;
}

export interface AvisPayload {
  nom:         string;
  email:       string;
  note:        number;
  commentaire: string;
  suggestion:  string;
}

@Injectable({ providedIn: 'root' })
export class AvisService {
  private http = inject(HttpClient);
  private base = 'http://127.0.0.1:8000/api/reviews';

  getAll(): Observable<Avis[]> {
    return this.http.get<Avis[]>(`${this.base}/`);
  }

  getStats(): Observable<AvisStats> {
    return this.http.get<AvisStats>(`${this.base}/stats/`);
  }

  submit(payload: AvisPayload): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base}/`, payload);
  }
}
