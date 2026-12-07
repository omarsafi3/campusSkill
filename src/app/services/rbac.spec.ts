import { provideHttpClient } from '@angular/common/http';
import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { authGuard } from '../guards/auth.guard';
import { AuthService } from './auth.service';
import { SessionRequestService } from './session-request.service';

describe('CampusSkill — Contrôle d’accès Pair-à-Pair (authGuard, Propriétaire & Mentor)', () => {
  let injector: EnvironmentInjector;
  let auth: AuthService;
  let requestService: SessionRequestService;

  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = { url: '/received-requests' } as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
    });
    injector = TestBed.inject(EnvironmentInjector);
    auth = TestBed.inject(AuthService);
    requestService = TestBed.inject(SessionRequestService);
  });

  it('authGuard redirige vers /login si déconnecté et autorise si connecté', () => {
    const blocked = runInInjectionContext(injector, () => authGuard(dummyRoute, dummyState));
    expect(blocked instanceof UrlTree).toBe(true);
    expect((blocked as UrlTree).toString()).toContain('/login');

    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'ahmed@campus.tn',
    });
    const allowed = runInInjectionContext(injector, () => authGuard(dummyRoute, dummyState));
    expect(allowed).toBe(true);
  });

  it('canManageSkill autorise uniquement l’étudiant créateur de la compétence', () => {
    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'ahmed@campus.tn',
    });
    expect(auth.canManageSkill({ userId: 1 })).toBe(true);
    expect(auth.canManageSkill({ userId: 2 })).toBe(false);
  });

  it('canManageReceivedRequest autorise uniquement le mentor propriétaire', () => {
    auth.currentUser.set({
      id: 2,
      name: 'Inès Mansouri',
      email: 'ines@campus.tn',
    });
    expect(auth.canManageReceivedRequest({ mentorId: 2 })).toBe(true);
    expect(auth.canManageReceivedRequest({ mentorId: 1 })).toBe(false);
  });

  it('SessionRequestService bloque la demande sur sa propre compétence et exige une connexion', async () => {
    await expect(firstValueFrom(requestService.getMyRequests())).rejects.toThrow(/Accès refusé/);
    await expect(firstValueFrom(requestService.getReceivedRequests())).rejects.toThrow(
      /Accès refusé/,
    );

    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'ahmed@campus.tn',
    });

    await expect(
      firstValueFrom(
        requestService.addRequest({
          userId: 1,
          mentorId: 1,
          skillId: 1,
          skillTitle: 'Angular & TypeScript Moderne',
          studentName: 'Ahmed Ben Ali',
          studentEmail: 'ahmed@campus.tn',
          preferredDate: '2026-12-20',
          message: 'Test auto-demande interdite.',
          status: 'En attente',
          createdAt: '2026-12-07',
        }),
      ),
    ).rejects.toThrow(/Action refusée/);
  });
});
