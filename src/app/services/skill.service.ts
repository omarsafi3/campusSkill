import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { Skill } from '../models/skill.model';
import { AuthService } from './auth.service';

// Service HTTP responsable des opérations CRUD des compétences avec vérification des permissions
@Injectable({ providedIn: 'root' })
export class SkillService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:3000/skills';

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
    return this.http
      .post<Skill>(this.apiUrl, payload)
      .pipe(catchError((err) => this.handleError('ajouter la compétence', err)));
  }

  // Vérifie dans le service que seul le propriétaire ou l'admin peut modifier la compétence
  updateSkill(id: number, skill: Partial<Skill>): Observable<Skill> {
    if (!this.auth.isAuthenticated()) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }

    return this.getSkillById(id).pipe(
      switchMap((existing) => {
        if (!this.auth.canManageSkill(existing)) {
          return throwError(
            () => new Error('Accès refusé : vous ne pouvez modifier que vos propres compétences.'),
          );
        }
        return this.http.patch<Skill>(`${this.apiUrl}/${id}`, skill);
      }),
      catchError((err) => this.rethrowOrHandle('mettre à jour la compétence', err)),
    );
  }

  // Mise à jour dédiée de la note moyenne après ajout/suppression d'un avis
  updateSkillRating(id: number, rating: number): Observable<Skill> {
    if (!this.auth.isAuthenticated()) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    return this.http
      .patch<Skill>(`${this.apiUrl}/${id}`, { rating })
      .pipe(catchError((err) => this.handleError('mettre à jour la note', err)));
  }

  // Vérifie dans le service que seul le propriétaire ou l'admin peut supprimer la compétence
  deleteSkill(id: number): Observable<void> {
    if (!this.auth.isAuthenticated()) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }

    return this.getSkillById(id).pipe(
      switchMap((existing) => {
        if (!this.auth.canManageSkill(existing)) {
          return throwError(
            () => new Error('Accès refusé : vous ne pouvez supprimer que vos propres compétences.'),
          );
        }
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
      }),
      catchError((err) => this.rethrowOrHandle('supprimer la compétence', err)),
    );
  }

  // Recherche plein texte via JSON Server (?q=terme) ou retour complet si terme vide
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

  private rethrowOrHandle(action: string, error: unknown): Observable<never> {
    if (error instanceof Error && !(error instanceof HttpErrorResponse)) {
      return throwError(() => error);
    }
    return this.handleError(action, error as HttpErrorResponse);
  }

  private handleError(action: string, error: HttpErrorResponse): Observable<never> {
    const message =
      error.status === 0
        ? 'Impossible de contacter le serveur JSON (http://localhost:3000). Vérifiez que "npm run api" est démarré.'
        : `Erreur lors de la tentative de ${action} (code ${error.status}).`;
    return throwError(() => new Error(message));
  }
}
