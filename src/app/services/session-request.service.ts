import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { RequestStatus, SessionRequest } from '../models/session-request.model';
import { AuthService } from './auth.service';

// Service HTTP responsable des demandes de mentorat avec contrôle d'accès par rôle
@Injectable({ providedIn: 'root' })
export class SessionRequestService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:3000/sessionRequests';

  // Réservé à l'administrateur : un étudiant ne peut pas consulter toutes les demandes
  getRequests(): Observable<SessionRequest[]> {
    if (!this.auth.isAdmin()) {
      return throwError(
        () => new Error("Accès refusé : seul l'administrateur peut consulter toutes les demandes."),
      );
    }
    return this.http
      .get<SessionRequest[]>(this.apiUrl)
      .pipe(catchError((err) => this.handleError('charger les demandes', err)));
  }

  // Retourne uniquement les demandes de l'utilisateur connecté
  getMyRequests(): Observable<SessionRequest[]> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    const params = new HttpParams().set('userId', String(user.id));
    return this.http
      .get<SessionRequest[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('charger vos demandes', err)));
  }

  getRequestById(id: number): Observable<SessionRequest> {
    return this.http
      .get<SessionRequest>(`${this.apiUrl}/${id}`)
      .pipe(catchError((err) => this.handleError('charger la demande', err)));
  }

  // Filtre automatiquement par userId si l'utilisateur est un étudiant
  getRequestsBySkill(skillId: number): Observable<SessionRequest[]> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    let params = new HttpParams().set('skillId', String(skillId));
    if (user.role === 'student') {
      params = params.set('userId', String(user.id));
    }
    return this.http
      .get<SessionRequest[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('charger les demandes de la compétence', err)));
  }

  addRequest(request: Omit<SessionRequest, 'id'>): Observable<SessionRequest> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    const payload: Omit<SessionRequest, 'id'> = { ...request, userId: user.id };
    return this.http
      .post<SessionRequest>(this.apiUrl, payload)
      .pipe(catchError((err) => this.handleError('enregistrer la demande', err)));
  }

  // Modification, validation et suppression réservées à l'administrateur
  updateRequest(id: number, request: Partial<SessionRequest>): Observable<SessionRequest> {
    if (!this.auth.canManageRequests()) {
      return throwError(
        () => new Error('Accès refusé : seul un administrateur peut modifier une demande.'),
      );
    }
    return this.http
      .patch<SessionRequest>(`${this.apiUrl}/${id}`, request)
      .pipe(catchError((err) => this.handleError('modifier la demande', err)));
  }

  updateRequestStatus(id: number, status: RequestStatus): Observable<SessionRequest> {
    return this.updateRequest(id, { status });
  }

  deleteRequest(id: number): Observable<void> {
    if (!this.auth.canManageRequests()) {
      return throwError(
        () => new Error('Accès refusé : seul un administrateur peut supprimer une demande.'),
      );
    }
    return this.http
      .delete<void>(`${this.apiUrl}/${id}`)
      .pipe(catchError((err) => this.handleError('supprimer la demande', err)));
  }

  // Vérifie qu'aucune demande active (non refusée) n'existe déjà pour cette compétence à cette date
  checkAvailability(skillId: number, preferredDate: string): Observable<boolean> {
    const params = new HttpParams()
      .set('skillId', String(skillId))
      .set('preferredDate', preferredDate);

    return this.http.get<SessionRequest[]>(this.apiUrl, { params }).pipe(
      map((matches) => matches.every((req) => req.status === 'Refusée')),
      catchError((err) => this.handleError('vérifier la disponibilité', err)),
    );
  }

  private handleError(action: string, error: HttpErrorResponse): Observable<never> {
    const message =
      error.status === 0
        ? 'Serveur JSON indisponible sur http://localhost:3000. Démarrez-le avec "npm run api".'
        : `Impossible de ${action} (code ${error.status}).`;
    return throwError(() => new Error(message));
  }
}
