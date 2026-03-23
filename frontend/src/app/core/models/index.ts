export interface AnimalType {
  id: number;
  nom: string;
  emoji: string;
}

export interface Categorie {
  id: number;
  nom: string;
  animal_type: AnimalType;
  image?: string;
}

export interface Produit {
  id: number;
  categorie: Categorie;
  nom: string;
  prix: string;
  stock: number;
  description: string;
  image?: string;
  poids?: string;
  marque?: string;
  created_at: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'client' | 'vendeur';
  ville?: string;
  phone?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: User;
  tokens: {
    access: string;
    refresh: string;
    expires_in?: number;
  };
}

export interface RegisterPayload {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  ville: string;
  phone?: string;
  password: string;
  password_confirm: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}
