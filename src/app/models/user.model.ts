// Rôles disponibles dans l'application CampusSkill
export type UserRole = 'student' | 'admin';

// Modèle complet d'un utilisateur stocké dans db.json
export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

// Utilisateur connecté conservé en session (sans mot de passe)
export type SessionUser = Omit<User, 'password'>;
