import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AnimalType, Categorie, Produit, ProductComment } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly API = 'http://localhost:8000/api/products';

  constructor(private http: HttpClient) {}

  // ── PUBLIC ──────────────────────────────────────────
  getAnimalTypes() {
    return this.http.get<AnimalType[]>(`${this.API}/animal-types/`);
  }

  getCategories() {
    return this.http.get<Categorie[]>(`${this.API}/categories/`);
  }

  getCategoriesByAnimal(animalId: number) {
    return this.http.get<Categorie[]>(`${this.API}/categories/${animalId}/`);
  }

  getCatalogue() {
    return this.http.get<Produit[]>(`${this.API}/catalogue/`);
  }

  // ── VENDEUR ADMIN ────────────────────────────────────
  // PRODUITS
  adminGetProducts() {
    return this.http.get<Produit[]>(`${this.API}/admin/products/`);
  }
  adminCreateProduct(data: FormData) {
    return this.http.post<Produit>(`${this.API}/admin/products/`, data);
  }
  adminUpdateProduct(id: number, data: FormData) {
    return this.http.patch<Produit>(`${this.API}/admin/products/${id}/`, data);
  }
  adminDeleteProduct(id: number) {
    return this.http.delete(`${this.API}/admin/products/${id}/`);
  }

  // CATÉGORIES
  adminGetCategories() {
    return this.http.get<Categorie[]>(`${this.API}/admin/categories/`);
  }
  adminCreateCategorie(data: FormData) {
    return this.http.post<Categorie>(`${this.API}/admin/categories/`, data);
  }
  adminUpdateCategorie(id: number, data: FormData) {
    return this.http.patch<Categorie>(`${this.API}/admin/categories/${id}/`, data);
  }
  adminDeleteCategorie(id: number) {
    return this.http.delete(`${this.API}/admin/categories/${id}/`);
  }

  // ANIMAL TYPES
  adminGetAnimalTypes() {
    return this.http.get<AnimalType[]>(`${this.API}/admin/animal-types/`);
  }
  adminCreateAnimalType(data: { nom: string; emoji: string }) {
    return this.http.post<AnimalType>(`${this.API}/admin/animal-types/`, data);
  }
  adminUpdateAnimalType(id: number, data: Partial<AnimalType>) {
    return this.http.patch<AnimalType>(`${this.API}/admin/animal-types/${id}/`, data);
  }
  adminDeleteAnimalType(id: number) {
    return this.http.delete(`${this.API}/admin/animal-types/${id}/`);
  }

  // ── COMMENTAIRES PRODUIT ────────────────────────────
  getComments(productId: number) {
    return this.http.get<ProductComment[]>(`${this.API}/${productId}/comments/`);
  }

  addComment(productId: number, content: string, parentId?: number) {
    const body: any = { content };
    if (parentId) body['parent'] = parentId;
    return this.http.post<ProductComment>(`${this.API}/${productId}/comments/`, body);
  }

  // ── LIKES PRODUIT ───────────────────────────────────
  likeProduct(productId: number) {
    return this.http.post<{ message: string; likes_count: number }>(`${this.API}/${productId}/like/`, {});
  }

  unlikeProduct(productId: number) {
    return this.http.delete<{ message: string; likes_count: number }>(`${this.API}/${productId}/like/`);
  }

  // ── FAVORIS ─────────────────────────────────────────
  addFavorite(productId: number) {
    return this.http.post<{ message: string }>(`${this.API}/${productId}/favorite/`, {});
  }

  removeFavorite(productId: number) {
    return this.http.delete<{ message: string }>(`${this.API}/${productId}/favorite/`);
  }

  getProduit(id: number) {
    return this.http.get<Produit>(`${this.API}/detail/${id}/`);
  }
}
