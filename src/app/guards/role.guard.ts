import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models/user.model';
import { AuthService } from '../services/auth.service';
import { CampusStateService } from '../services/campus-state.service';

// Fabrique de Guard fonctionnel : autorise uniquement les rôles précisés pour la route
export const roleGuard = (allowedRoles: readonly UserRole[]): CanActivateFn => {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const campusState = inject(CampusStateService);

    if (!auth.isAuthenticated()) {
      return router.createUrlTree(['/login'], {
        queryParams: { returnUrl: state.url },
      });
    }

    if (auth.hasRole(allowedRoles)) {
      return true;
    }

    campusState.notify('Accès refusé : vous ne disposez pas des droits nécessaires.', 'error');
    return router.createUrlTree(['/unauthorized']);
  };
};
