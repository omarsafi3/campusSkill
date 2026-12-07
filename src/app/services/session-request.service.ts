import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { RequestStatus, SessionRequest } from '../models/session-request.model';
import { AuthService } from './auth.service';

// Service HTTP pour les demandes de séances (envoyées et reçues)
@Injectable({ providedIn: 'root' })
export class SessionRequestService {
  private readonly apiUrl = 'http://localhost:3000/sessionRequests';

  constructor(
    private http: HttpClient,
    private auth: AuthService,
  ) {}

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
    return this.http
      .post<SessionRequest>(this.apiUrl, { ...request, userId: user.id })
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

  private handleError(action: string, error: HttpErrorResponse): Observable<never> {
    const message =
      error.status === 0
        ? 'Serveur JSON indisponible sur http://localhost:3000. Démarrez-le avec "npm run api".'
        : `Impossible de ${action} (code ${error.status}).`;
    return throwError(() => new Error(message));
  }
}
