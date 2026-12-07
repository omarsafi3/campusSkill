import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { RequestStatus, SessionRequest } from '../models/session-request.model';
import { AuthService } from './auth.service';

// Service HTTP responsable des demandes de mentorat (envoyées et reçues entre pairs)
@Injectable({ providedIn: 'root' })
export class SessionRequestService {
  private readonly apiUrl = 'http://localhost:3000/sessionRequests';

  constructor(
    private http: HttpClient,
    private auth: AuthService,
  ) {}

  // Demandes envoyées par l'étudiant connecté
  getMyRequests(): Observable<SessionRequest[]> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    const params = new HttpParams().set('userId', String(user.id));
    return this.http
      .get<SessionRequest[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('charger vos demandes envoyées', err)));
  }

  // Demandes reçues sur les compétences du mentor connecté
  getReceivedRequests(): Observable<SessionRequest[]> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    const params = new HttpParams().set('mentorId', String(user.id));
    return this.http
      .get<SessionRequest[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('charger les demandes reçues', err)));
  }

  // Demandes de l'étudiant connecté pour cette compétence
  getRequestsBySkill(skillId: number): Observable<SessionRequest[]> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    const params = new HttpParams()
      .set('skillId', String(skillId))
      .set('userId', String(user.id));

    return this.http
      .get<SessionRequest[]>(this.apiUrl, { params })
      .pipe(catchError((err) => this.handleError('charger les demandes de la compétence', err)));
  }

  addRequest(request: Omit<SessionRequest, 'id'>): Observable<SessionRequest> {
    const user = this.auth.currentUser();
    if (!user) {
      return throwError(() => new Error('Accès refusé : veuillez vous connecter.'));
    }
    if (request.mentorId === user.id) {
      return throwError(
        () => new Error('Action refusée : vous ne pouvez pas demander votre propre compétence.'),
      );
    }
    const payload: Omit<SessionRequest, 'id'> = { ...request, userId: user.id };
    return this.http
      .post<SessionRequest>(this.apiUrl, payload)
      .pipe(catchError((err) => this.handleError('enregistrer la demande', err)));
  }

  updateRequestStatus(id: number, status: RequestStatus): Observable<SessionRequest> {
    return this.http
      .patch<SessionRequest>(`${this.apiUrl}/${id}`, { status })
      .pipe(catchError((err) => this.handleError('modifier la demande', err)));
  }

  deleteRequest(id: number): Observable<void> {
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
