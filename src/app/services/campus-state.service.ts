import { Injectable, computed, signal } from '@angular/core';
import { Skill } from '../models/skill.model';
import { SessionRequest } from '../models/session-request.model';

export interface CampusNotification {
  type: 'success' | 'error' | 'info';
  message: string;
}

// État global partagé par toute l'application via Angular Signals (sans duplication ni effect)
@Injectable({ providedIn: 'root' })
export class CampusStateService {
  readonly skills = signal<Skill[]>([]);
  readonly requests = signal<SessionRequest[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notification = signal<CampusNotification | null>(null);

  // Compteurs dérivés automatiquement avec computed()
  readonly totalSkillsCount = computed(() => this.skills().length);
  readonly availableSkillsCount = computed(
    () => this.skills().filter((skill) => skill.available).length,
  );
  readonly pendingRequestsCount = computed(
    () => this.requests().filter((req) => req.status === 'En attente').length,
  );
  readonly validatedRequestsCount = computed(
    () => this.requests().filter((req) => req.status === 'Validée').length,
  );

  private notificationTimer: ReturnType<typeof setTimeout> | null = null;

  setSkills(skills: Skill[]): void {
    this.skills.set(skills);
  }

  addSkill(skill: Skill): void {
    this.skills.update((list) => [...list, skill]);
  }

  updateSkill(updated: Skill): void {
    this.skills.update((list) =>
      list.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  removeSkill(id: number): void {
    this.skills.update((list) => list.filter((item) => item.id !== id));
  }

  setRequests(requests: SessionRequest[]): void {
    this.requests.set(requests);
  }

  addRequest(request: SessionRequest): void {
    this.requests.update((list) => [...list, request]);
  }

  updateRequest(updated: SessionRequest): void {
    this.requests.update((list) =>
      list.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  removeRequest(id: number): void {
    this.requests.update((list) => list.filter((item) => item.id !== id));
  }

  notify(message: string, type: CampusNotification['type'] = 'success'): void {
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
    }
    this.notification.set({ type, message });
    this.notificationTimer = setTimeout(() => {
      this.notification.set(null);
      this.notificationTimer = null;
    }, 4000);
  }

  clearNotification(): void {
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
      this.notificationTimer = null;
    }
    this.notification.set(null);
  }

  // Réinitialise les données en mémoire lors de la déconnexion
  clear(): void {
    this.skills.set([]);
    this.requests.set([]);
    this.error.set(null);
    this.loading.set(false);
  }
}
