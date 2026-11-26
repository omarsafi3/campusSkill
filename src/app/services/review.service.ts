import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { Review } from '../models/review.model';
import { SessionRequest } from '../models/session-request.model';
import { AuthService } from './auth.service';

// Service HTTP responsable des évaluations avec contrôle d'accès par rôle
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:3000/reviews';
  private readonly requestsUrl = 'http://localhost:3000/sessionRequests';

  getReviewsBySkill(skillId: number): Observable<Review[]> {
    const params = new HttpParams().set('skillId', String(skillId));
    return this.http
      .get<Review[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('charger les évaluations', err)));
  }

  // Réservé à l'administrateur pour la page de modération des avis
  getAllReviews(): Observable<Review[]> {
    if (!this.auth.canManageReviews()) {
      return throwError(
        () => new Error("Accès refusé : seul l'administrateur peut modérer tous les avis."),
      );
    }
    return this.http
      .get<Review[]>(this.apiUrl)
      .pipe(catchError((err) => this.handleError('charger tous les avis', err)));
  }

  // Règle métier : l'étudiant doit avoir une séance "Terminée" sur cette compétence
  addReview(review: Omit<Review, 'id'>): Observable<Review> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }

    let params = new HttpParams()
      .set('skillId', String(review.skillId))
      .set('status', 'Terminée');
    if (user.role === 'student') {
      params = params.set('userId', String(user.id));
    }

    return this.http.get<SessionRequest[]>(this.requestsUrl, { params }).pipe(
      switchMap((completed) => {
        if (completed.length === 0) {
          return throwError(
            () => new Error("Une évaluation n'est autorisée qu'après une séance terminée."),
          );
        }
        return this.http.post<Review>(this.apiUrl, review);
      }),
      catchError((err) => {
        if (err instanceof Error && !(err instanceof HttpErrorResponse)) {
          return throwError(() => err);
        }
        return this.handleError('publier votre évaluation', err);
      }),
    );
  }

  // Suppression d'avis réservée à l'administrateur
  deleteReview(id: number): Observable<void> {
    if (!this.auth.canManageReviews()) {
      return throwError(
        () => new Error('Accès refusé : seul un administrateur peut supprimer un avis.'),
      );
    }
    return this.http
      .delete<void>(`${this.apiUrl}/${id}`)
      .pipe(catchError((err) => this.handleError('supprimer cette évaluation', err)));
  }

  private handleError(action: string, error: HttpErrorResponse): Observable<never> {
    const message =
      error.status === 0
        ? 'Serveur JSON inaccessible (http://localhost:3000).'
        : `Erreur lors de la tentative de ${action} (code ${error.status}).`;
    return throwError(() => new Error(message));
  }
}
