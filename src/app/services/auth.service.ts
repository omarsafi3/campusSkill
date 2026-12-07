import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { SessionUser, User } from '../models/user.model';
import { CampusStateService } from './campus-state.service';

// Service d'authentification et de contrôle de propriété (étudiants pairs)
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/users';
  private readonly storageKey = 'campusskill_user';

  // Signal réactif contenant l'étudiant connecté (sans mot de passe)
  readonly currentUser = signal<SessionUser | null>(this.readStoredUser());
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  constructor(
    private http: HttpClient,
    private router: Router,
    private state: CampusStateService,
  ) {}

  login(email: string, password: string): Observable<SessionUser> {
    const cleanEmail = email.trim().toLowerCase();
    const params = new HttpParams().set('email', cleanEmail);

    return this.http.get<User[]>(this.apiUrl, { params }).pipe(
      map((users) => {
        const match = users.find(
          (u) => u.email.toLowerCase() === cleanEmail && u.password === password,
        );
        if (!match) {
          throw new Error('Email ou mot de passe incorrect.');
        }
        return {
          id: match.id,
          name: match.name,
          email: match.email,
        };
      }),
      tap((sessionUser) => {
        this.currentUser.set(sessionUser);
        localStorage.setItem(this.storageKey, JSON.stringify(sessionUser));
      }),
      catchError((err) => {
        if (err instanceof Error && !(err instanceof HttpErrorResponse)) {
          return throwError(() => err);
        }
        const message =
          err.status === 0
            ? 'Serveur JSON inaccessible (http://localhost:3000). Démarrez "npm run api".'
            : 'Erreur lors de la connexion.';
        return throwError(() => new Error(message));
      }),
    );
  }

  logout(): void {
    this.currentUser.set(null);
    localStorage.removeItem(this.storageKey);
    this.state.clear();
    this.state.notify('Vous êtes déconnecté.', 'info');
    this.router.navigate(['/login']);
  }

  // Seul l'étudiant créateur peut modifier ou supprimer sa compétence
  canManageSkill(skill: { userId: number }): boolean {
    const user = this.currentUser();
    return user !== null && skill.userId === user.id;
  }

  // Seul le mentor propriétaire peut traiter une demande reçue
  canManageReceivedRequest(request: { mentorId: number }): boolean {
    const user = this.currentUser();
    return user !== null && request.mentorId === user.id;
  }

  private readStoredUser(): SessionUser | null {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      return null;
    }
  }
}
