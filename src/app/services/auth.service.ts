import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { Skill } from '../models/skill.model';
import { SessionUser, User, UserRole } from '../models/user.model';
import { CampusStateService } from './campus-state.service';

// Service d'authentification et de contrôle des permissions (démonstration universitaire avec JSON Server)
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly state = inject(CampusStateService);

  private readonly apiUrl = 'http://localhost:3000/users';
  private readonly storageKey = 'campusskill_user';

  // Signal réactif contenant l'utilisateur connecté (sans mot de passe)
  readonly currentUser = signal<SessionUser | null>(this.readStoredUser());
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');
  readonly isStudent = computed(() => this.currentUser()?.role === 'student');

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
        const sessionUser: SessionUser = {
          id: match.id,
          name: match.name,
          email: match.email,
          role: match.role,
        };
        return sessionUser;
      }),
      tap((sessionUser) => {
        this.currentUser.set(sessionUser);
        this.saveStoredUser(sessionUser);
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
    this.removeStoredUser();
    this.state.clear();
    this.state.notify('Vous êtes déconnecté.', 'info');
    this.router.navigate(['/login']);
  }

  hasRole(roles: readonly UserRole[]): boolean {
    const user = this.currentUser();
    return user !== null && roles.includes(user.role);
  }

  // Un étudiant ne peut gérer que ses propres compétences ; l'administrateur peut tout gérer
  canManageSkill(skill: Pick<Skill, 'userId'>): boolean {
    const user = this.currentUser();
    if (!user) {
      return false;
    }
    return user.role === 'admin' || skill.userId === user.id;
  }

  canManageRequests(): boolean {
    return this.isAdmin();
  }

  canManageReviews(): boolean {
    return this.isAdmin();
  }

  private readStoredUser(): SessionUser | null {
    try {
      const raw = globalThis.localStorage?.getItem(this.storageKey);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as SessionUser;
      if (parsed && typeof parsed.id === 'number' && (parsed.role === 'student' || parsed.role === 'admin')) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  private saveStoredUser(user: SessionUser): void {
    try {
      globalThis.localStorage?.setItem(this.storageKey, JSON.stringify(user));
    } catch {
      // Ignore si le stockage local est bloqué
    }
  }

  private removeStoredUser(): void {
    try {
      globalThis.localStorage?.removeItem(this.storageKey);
    } catch {
      // Ignore
    }
  }
}
