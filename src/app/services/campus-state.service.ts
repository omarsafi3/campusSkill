import { Injectable, computed, effect, signal } from '@angular/core';
import { SessionRequest } from '../models/session-request.model';
import { Skill } from '../models/skill.model';

export interface CampusNotification {
  type: 'success' | 'error' | 'info';
  message: string;
}

// État global partagé par toute l'application via Angular Signals
@Injectable({ providedIn: 'root' })
export class CampusStateService {
  readonly skills = signal<Skill[]>([]);
  readonly sentRequests = signal<SessionRequest[]>([]);
  readonly receivedRequests = signal<SessionRequest[]>([]);
  readonly notification = signal<CampusNotification | null>(null);

  // Compteurs dérivés automatiquement avec computed()
  readonly totalSkillsCount = computed(() => this.skills().length);
  readonly availableSkillsCount = computed(
    () => this.skills().filter((skill) => skill.available).length,
  );
  // Nombre de demandes en attente reçues par le mentor connecté (affiché dans la Navbar)
  readonly pendingRequestsCount = computed(
    () => this.receivedRequests().filter((req) => req.status === 'En attente').length,
  );
  readonly validatedRequestsCount = computed(
    () => this.receivedRequests().filter((req) => req.status === 'Validée').length,
  );
  readonly sentPendingRequestsCount = computed(
    () => this.sentRequests().filter((req) => req.status === 'En attente').length,
  );

  private notificationTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Suivi simple des compteurs partagés avec effect()
    effect(() => {
      console.log(
        `[CampusState] ${this.totalSkillsCount()} compétence(s), ${this.pendingRequestsCount()} demande(s) reçue(s) en attente`,
      );
    });
  }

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

  setSentRequests(requests: SessionRequest[]): void {
    this.sentRequests.set(requests);
  }

  addSentRequest(request: SessionRequest): void {
    this.sentRequests.update((list) => [...list, request]);
  }

  setReceivedRequests(requests: SessionRequest[]): void {
    this.receivedRequests.set(requests);
  }

  updateReceivedRequest(updated: SessionRequest): void {
    this.receivedRequests.update((list) =>
      list.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  removeReceivedRequest(id: number): void {
    this.receivedRequests.update((list) => list.filter((item) => item.id !== id));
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
    this.sentRequests.set([]);
    this.receivedRequests.set([]);
  }
}
