import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AnimalAdoption, AnimalComment, AnimalLike } from '../models';

@Injectable({ providedIn: 'root' })
export class AdoptionService {
  private readonly API = 'http://localhost:8000/api/adoption';

  constructor(private http: HttpClient) {}

  // ── PUBLIC ──────────────────────────────────────────
  getAnimalsDisponibles() {
    return this.http.get<AnimalAdoption[]>(`${this.API}/`);
  }

  getAnimal(id: number) {
    return this.http.get<AnimalAdoption>(`${this.API}/${id}/`);
  }

  // ── AUTHENTICATED ────────────────────────────────────
  createAnnonce(data: FormData) {
    return this.http.post<AnimalAdoption>(`${this.API}/create/`, data);
  }

  getMesAnimaux(statut?: 'DISPONIBLE' | 'ADOPTE') {
    const params = statut ? `?status=${statut}` : '';
    return this.http.get<AnimalAdoption[]>(`${this.API}/my-animals/${params}`);
  }

  marquerAdopte(id: number) {
    return this.http.patch<{ message: string }>(`${this.API}/${id}/adopted/`, {});
  }

  // ── COMMENTAIRES ────────────────────────────────────
  getComments(animalId: number) {
    return this.http.get<AnimalComment[]>(`${this.API}/${animalId}/comments/`);
  }

  addComment(animalId: number, content: string, parentId?: number) {
    const body: any = { content };
    if (parentId) body['parent'] = parentId;
    return this.http.post<AnimalComment>(`${this.API}/${animalId}/comments/`, body);
  }

  // ── LIKES ───────────────────────────────────────────
  likeAnimal(animalId: number) {
    return this.http.post<{ message: string; likes_count: number }>(`${this.API}/${animalId}/like/`, {});
  }

  unlikeAnimal(animalId: number) {
    return this.http.delete<{ message: string; likes_count: number }>(`${this.API}/${animalId}/like/`);
  }
}
