// Modèle complet d'un étudiant stocké dans db.json
export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
}

// Étudiant connecté conservé en session (sans mot de passe)
export interface SessionUser {
  id: number;
  name: string;
  email: string;
}
