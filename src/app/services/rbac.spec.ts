import { provideHttpClient } from '@angular/common/http';
import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { authGuard } from '../guards/auth.guard';
import { roleGuard } from '../guards/role.guard';
import { AuthService } from './auth.service';
import { ReviewService } from './review.service';
import { SessionRequestService } from './session-request.service';

describe('CampusSkill — RBAC (Guards, Permissions et Services)', () => {
  let injector: EnvironmentInjector;
  let auth: AuthService;
  let requestService: SessionRequestService;
  let reviewService: ReviewService;

  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = { url: '/admin/requests' } as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
    });
    injector = TestBed.inject(EnvironmentInjector);
    auth = TestBed.inject(AuthService);
    requestService = TestBed.inject(SessionRequestService);
    reviewService = TestBed.inject(ReviewService);
  });

  it('authGuard redirige vers /login si déconnecté et autorise si connecté', () => {
    const blocked = runInInjectionContext(injector, () => authGuard(dummyRoute, dummyState));
    expect(blocked instanceof UrlTree).toBe(true);
    expect((blocked as UrlTree).toString()).toContain('/login');

    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'student@campus.tn',
      role: 'student',
    });
    const allowed = runInInjectionContext(injector, () => authGuard(dummyRoute, dummyState));
    expect(allowed).toBe(true);
  });

  it('roleGuard bloque un étudiant sur une route admin et autorise un admin', () => {
    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'student@campus.tn',
      role: 'student',
    });
    const adminGuard = roleGuard(['admin']);
    const denied = runInInjectionContext(injector, () => adminGuard(dummyRoute, dummyState));
    expect(denied instanceof UrlTree).toBe(true);
    expect((denied as UrlTree).toString()).toBe('/unauthorized');

    auth.currentUser.set({
      id: 2,
      name: 'Administrateur',
      email: 'admin@campus.tn',
      role: 'admin',
    });
    const allowed = runInInjectionContext(injector, () => adminGuard(dummyRoute, dummyState));
    expect(allowed).toBe(true);
  });

  it('canManageSkill autorise uniquement le propriétaire étudiant ou un administrateur', () => {
    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'student@campus.tn',
      role: 'student',
    });
    expect(auth.canManageSkill({ userId: 1 })).toBe(true);
    expect(auth.canManageSkill({ userId: 3 })).toBe(false);

    auth.currentUser.set({
      id: 2,
      name: 'Administrateur',
      email: 'admin@campus.tn',
      role: 'admin',
    });
    expect(auth.canManageSkill({ userId: 3 })).toBe(true);
  });

  it('les services rejettent les actions admin si un étudiant les appelle directement', async () => {
    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'student@campus.tn',
      role: 'student',
    });

    await expect(firstValueFrom(requestService.getRequests())).rejects.toThrow(/Accès refusé/);
    await expect(
      firstValueFrom(requestService.updateRequestStatus(1, 'Validée')),
    ).rejects.toThrow(/Accès refusé/);
    await expect(firstValueFrom(reviewService.deleteReview(1))).rejects.toThrow(/Accès refusé/);
  });
});
