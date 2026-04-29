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

export interface Commande {
  id: number;
  date_creation: string;
  statut: string;
  total_ht: string;
  adresse_livraison: string;
  numero_telephone?: string;
  nb_produits?: number;
  lignes?: LigneCommande[];
}

export interface LigneCommande {
  produit: number | Produit;
  quantite: number;
  prix_unitaire?: string;
}

export interface CommentReply {
  id: number;
  user: number;
  username: string;
  content: string;
  created_at: string;
}

export interface ProductComment {
  id: number;
  product: number;
  user: number;
  username: string;
  content: string;
  created_at: string;
  parent?: number | null;
  replies?: CommentReply[];
}

export interface AnimalAdoption {
  id: number;
  nom: string;
  espece: string;
  description?: string;
  photo?: string;
  telephone: string;
  statut: 'DISPONIBLE' | 'ADOPTE';
  created_at: string;
  owner: number;
  likes_count?: number;
  user_liked?: boolean;
}

export interface AnimalComment {
  id: number;
  animal: number;
  user: number;
  username: string;
  content: string;
  created_at: string;
  parent?: number | null;
  replies?: CommentReply[];
}

export interface AnimalLike {
  id: number;
  animal: number;
  user: number;
  created_at: string;
}
