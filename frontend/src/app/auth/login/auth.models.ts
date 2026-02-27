export interface UserCredentials {
  username?: string;
  email?: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
  ville: string;
}

export interface AuthResponse {
  tokens: {
    access: string;
    refresh: string;
  };
  // Ajoutez d'autres propriétés utilisateur si votre backend les renvoie
}