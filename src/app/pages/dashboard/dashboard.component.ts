import { Component, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatusBadgeDirective } from '../../directives/status-badge.directive';
import { SessionRequest } from '../../models/session-request.model';
import { SKILL_CATEGORIES, Skill } from '../../models/skill.model';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';
import { SkillService } from '../../services/skill.service';

// Tableau de bord étudiant : compétences du campus et demandes reçues en tant que mentor
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe, TitleCasePipe, StatusBadgeDirective],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor(
    private skillService: SkillService,
    private requestService: SessionRequestService,
    public state: CampusStateService,
  ) {}

  // 4 compétences les plus récentes
  get recentSkills(): Skill[] {
    return [...this.state.skills()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4);
  }

  // 4 dernières demandes reçues sur les compétences du mentor connecté
  get recentReceivedRequests(): SessionRequest[] {
    return [...this.state.receivedRequests()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4);
  }

  get categoryBreakdown() {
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
  }

  ngOnInit(): void {
    this.refreshDashboard();
  }

  refreshDashboard(): void {
    this.loading.set(true);
    this.error.set(null);
    this.loadSkills();
    this.loadSentRequests();
    this.loadReceivedRequests();
  }

  private loadSkills(): void {
    this.skillService.getSkills().subscribe({
      next: (skills) => {
        this.state.setSkills(skills);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  private loadSentRequests(): void {
    this.requestService.getMyRequests().subscribe({
      next: (sent) => this.state.setSentRequests(sent),
      error: (err: Error) => this.error.set(err.message),
    });
  }

  private loadReceivedRequests(): void {
    this.requestService.getReceivedRequests().subscribe({
      next: (received) => this.state.setReceivedRequests(received),
      error: (err: Error) => this.error.set(err.message),
    });
  }
}
