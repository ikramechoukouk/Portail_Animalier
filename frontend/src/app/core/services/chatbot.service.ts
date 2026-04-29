import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const BASE = 'http://127.0.0.1:8000/api';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ProductResult {
  id: number;
  nom: string;
  prix: number;
  description: string;
  marque: string;
  poids: string;
  stock: number;
  categorie: string;
  animal_type: string;
  image: string | null;
}

export interface AnimalResult {
  id: number;
  nom: string;
  espece: string;
  description: string;
  telephone: string;
  photo: string | null;
  date_ajout: string;
}

export interface ToolData {
  tool: string;
  result: {
    products?: ProductResult[];
    animals?: AnimalResult[];
    count?: number;
    orders?: { id: number; statut: string; total_ht: number; date: string; produits: string[] }[];
    checkout_url?: string;
    commande_id?: number;
    total?: number;
    success?: boolean;
    error?: string;
    // single product detail fields
    id?: number;
    nom?: string;
    prix?: number;
    description?: string;
    marque?: string;
    poids?: string;
    stock?: number;
    categorie?: string;
    animal_type?: string;
    image?: string | null;
  };
}

export interface ChatResponse {
  message: string;
  tool_data: ToolData[];
}

@Injectable({ providedIn: 'root' })
export class ChatbotService {
  private http = inject(HttpClient);

  chat(messages: ChatMessage[]): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${BASE}/chatbot/chat/`, { messages });
  }
}
