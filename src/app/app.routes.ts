import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';
import { AdminReviewsComponent } from './pages/admin-reviews/admin-reviews.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { LoginComponent } from './pages/login/login.component';
import { MyRequestsComponent } from './pages/my-requests/my-requests.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { RequestsManagerComponent } from './pages/requests-manager/requests-manager.component';
import { SkillDetailComponent } from './pages/skill-detail/skill-detail.component';
import { SkillFormComponent } from './pages/skill-form/skill-form.component';
import { SkillListComponent } from './pages/skill-list/skill-list.component';
import { UnauthorizedComponent } from './pages/unauthorized/unauthorized.component';

// Configuration des routes Standalone protégées par AuthGuard et RoleGuard
export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'unauthorized', component: UnauthorizedComponent, canActivate: [authGuard] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'skills', component: SkillListComponent, canActivate: [authGuard] },
  {
    path: 'skills/new',
    component: SkillFormComponent,
    canActivate: [authGuard, roleGuard(['student', 'admin'])],
  },
  {
    path: 'skills/edit/:id',
    component: SkillFormComponent,
    canActivate: [authGuard, roleGuard(['student', 'admin'])],
  },
  { path: 'skills/:id', component: SkillDetailComponent, canActivate: [authGuard] },
  {
    path: 'my-requests',
    component: MyRequestsComponent,
    canActivate: [authGuard, roleGuard(['student'])],
  },
  {
    path: 'admin/requests',
    component: RequestsManagerComponent,
    canActivate: [authGuard, roleGuard(['admin'])],
  },
  {
    path: 'admin/reviews',
    component: AdminReviewsComponent,
    canActivate: [authGuard, roleGuard(['admin'])],
  },
  // Redirections de compatibilité depuis les anciennes routes
  { path: 'propose', redirectTo: 'skills/new', pathMatch: 'full' },
  { path: 'edit/:id', redirectTo: 'skills/edit/:id', pathMatch: 'full' },
  { path: 'requests', redirectTo: 'admin/requests', pathMatch: 'full' },
  { path: '**', component: NotFoundComponent },
];
