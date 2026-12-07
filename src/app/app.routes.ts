import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { LoginComponent } from './pages/login/login.component';
import { MyRequestsComponent } from './pages/my-requests/my-requests.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { RequestsManagerComponent } from './pages/requests-manager/requests-manager.component';
import { SkillDetailComponent } from './pages/skill-detail/skill-detail.component';
import { SkillFormComponent } from './pages/skill-form/skill-form.component';
import { SkillListComponent } from './pages/skill-list/skill-list.component';

// Configuration des routes Standalone protégées par authGuard (accès pair-à-pair entre étudiants)
export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'skills', component: SkillListComponent, canActivate: [authGuard] },
  { path: 'skills/new', component: SkillFormComponent, canActivate: [authGuard] },
  { path: 'skills/edit/:id', component: SkillFormComponent, canActivate: [authGuard] },
  { path: 'skills/:id', component: SkillDetailComponent, canActivate: [authGuard] },
  { path: 'my-requests', component: MyRequestsComponent, canActivate: [authGuard] },
  { path: 'received-requests', component: RequestsManagerComponent, canActivate: [authGuard] },
  { path: '**', component: NotFoundComponent },
];
