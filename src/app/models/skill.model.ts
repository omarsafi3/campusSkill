// Catégories et niveaux autorisés pour une compétence CampusSkill
export type SkillCategory =
  | 'Programmation'
  | 'Langues'
  | 'Design'
  | 'Mathématiques'
  | 'Bureautique';

export type SkillLevel = 'Débutant' | 'Intermédiaire' | 'Avancé';

export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  'Programmation',
  'Langues',
  'Design',
  'Mathématiques',
  'Bureautique',
];

export const SKILL_LEVELS: readonly SkillLevel[] = [
  'Débutant',
  'Intermédiaire',
  'Avancé',
];

// Modèle principal représentant une compétence proposée par un étudiant mentor
export interface Skill {
  id: number;
  userId: number;
  title: string;
  category: SkillCategory;
  level: SkillLevel;
  mentorName: string;
  mentorEmail: string;
  description: string;
  durationMinutes: number;
  rating: number;
  createdAt: string;
  available: boolean;
}
