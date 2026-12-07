import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { Review } from '../models/review.model';

// Service HTTP responsable des évaluations étudiantes
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly apiUrl = 'http://localhost:3000/reviews';

  constructor(private http: HttpClient) {}

  getReviewsBySkill(skillId: number): Observable<Review[]> {
    const params = new HttpParams().set('skillId', String(skillId));
    return this.http
      .get<Review[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('charger les évaluations', err)));
  }

  addReview(review: Omit<Review, 'id'>): Observable<Review> {
    return this.http
      .post<Review>(this.apiUrl, review)
      .pipe(catchError((err) => this.handleError('publier votre évaluation', err)));
  }

  private handleError(action: string, error: HttpErrorResponse): Observable<never> {
    const message =
      error.status === 0
        ? 'Serveur JSON inaccessible (http://localhost:3000).'
        : `Erreur lors de la tentative de ${action} (code ${error.status}).`;
    return throwError(() => new Error(message));
  }
}
