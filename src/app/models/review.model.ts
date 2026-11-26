// Modèle représentant une évaluation étudiante liée à une compétence via skillId
export interface Review {
  id: number;
  skillId: number;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}
