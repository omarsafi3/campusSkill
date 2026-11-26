// Statuts possibles du cycle de vie d'une demande de mentorat
export type RequestStatus = 'En attente' | 'Validée' | 'Refusée' | 'Terminée';

export const REQUEST_STATUSES: readonly RequestStatus[] = [
  'En attente',
  'Validée',
  'Refusée',
  'Terminée',
];

// Modèle représentant une demande de séance liée à une compétence via skillId et à l'étudiant via userId
export interface SessionRequest {
  id: number;
  userId: number;
  skillId: number;
  skillTitle: string;
  studentName: string;
  studentEmail: string;
  preferredDate: string;
  message: string;
  status: RequestStatus;
  createdAt: string;
}
