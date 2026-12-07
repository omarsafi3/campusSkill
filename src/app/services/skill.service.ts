import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { Skill } from '../models/skill.model';
import { AuthService } from './auth.service';

// Service HTTP CRUD pour les compétences
@Injectable({ providedIn: 'root' })
export class SkillService {
  private readonly apiUrl = 'http://localhost:3000/skills';

  constructor(
    private http: HttpClient,
    private auth: AuthService,
  ) {}

  getSkills(): Observable<Skill[]> {
    return this.http
      .get<Skill[]>(this.apiUrl)
      .pipe(catchError((err) => this.handleError('charger les compétences', err)));
  }

  getSkillById(id: number): Observable<Skill> {
    return this.http
      .get<Skill>(`${this.apiUrl}/${id}`)
      .pipe(catchError((err) => this.handleError('charger la compétence', err)));
  }

  addSkill(skill: Omit<Skill, 'id'>): Observable<Skill> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    const payload: Omit<Skill, 'id'> = { ...skill, userId: skill.userId || user.id };
    return this.http.post<Skill>(this.apiUrl, payload).pipe(
      tap((created) => console.log('[SkillService] Compétence ajoutée :', created.title)),
      catchError((err) => this.handleError('ajouter la compétence', err)),
    );
  }

  updateSkill(id: number, skill: Partial<Skill>): Observable<Skill> {
    return this.http.patch<Skill>(`${this.apiUrl}/${id}`, skill).pipe(
      tap((updated) => console.log('[SkillService] Compétence mise à jour :', updated.title)),
      catchError((err) => this.handleError('mettre à jour la compétence', err)),
    );
  }

  // Mise à jour de la note moyenne après ajout d'un avis
  updateSkillRating(id: number, rating: number): Observable<Skill> {
    return this.http
      .patch<Skill>(`${this.apiUrl}/${id}`, { rating })
      .pipe(catchError((err) => this.handleError('mettre à jour la note', err)));
  }

  deleteSkill(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => console.log('[SkillService] Compétence supprimée :', id)),
      catchError((err) => this.handleError('supprimer la compétence', err)),
    );
  }

  // Recherche plein texte via JSON Server (?q=terme)
  searchSkills(term: string): Observable<Skill[]> {
    const trimmed = term.trim();
    if (!trimmed) {
      return this.getSkills();
    }
    const params = new HttpParams().set('q', trimmed);
    return this.http
      .get<Skill[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('rechercher des compétences', err)));
  }

  private handleError(action: string, error: HttpErrorResponse): Observable<never> {
    const message =
      error.status === 0
        ? 'Impossible de contacter le serveur JSON (http://localhost:3000). Vérifiez que "npm run api" est démarré.'
        : `Erreur lors de la tentative de ${action} (code ${error.status}).`;
    return throwError(() => new Error(message));
  }
}
