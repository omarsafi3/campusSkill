import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SKILL_CATEGORIES } from '../../models/skill.model';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';
import { SkillService } from '../../services/skill.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

// Tableau de bord adapté dynamiquement au rôle connecté (Étudiant ou Administrateur)
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe, TitleCasePipe, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private readonly skillService = inject(SkillService);
  private readonly requestService = inject(SessionRequestService);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly state = inject(CampusStateService);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  // 4 compétences les plus récentes
  readonly recentSkills = computed(() =>
    [...this.state.skills()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4),
  );

  // 4 dernières demandes (toutes pour l'admin, personnelles pour l'étudiant)
  readonly recentRequests = computed(() =>
    [...this.state.requests()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4),
  );

  readonly categoryBreakdown = computed(() => {
    const skills = this.state.skills();
    const total = skills.length || 1;
    return SKILL_CATEGORIES.map((category) => {
      const count = skills.filter((s) => s.category === category).length;
      return {
        category,
        count,
        percent: Math.round((count / total) * 100),
      };
    });
  });

  ngOnInit(): void {
    this.refreshDashboard();
  }

  refreshDashboard(): void {
    this.loading.set(true);
    this.error.set(null);

    const requests$ = this.auth.isAdmin()
      ? this.requestService.getRequests()
      : this.requestService.getMyRequests();

    forkJoin({
      skills: this.skillService.getSkills(),
      requests: requests$,
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ skills, requests }) => {
          this.state.setSkills(skills);
          this.state.setRequests(requests);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }
}
