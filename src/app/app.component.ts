import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from './services/auth.service';
import { CampusStateService } from './services/campus-state.service';
import { SessionRequestService } from './services/session-request.service';
import { SkillService } from './services/skill.service';
import { NavbarComponent } from './shared/components/navbar/navbar.component';

// Composant racine Standalone : barre de navigation conditionnelle, toast et RouterOutlet
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  styleUrl: './app.component.css',
  templateUrl: './app.component.html',
})
export class App implements OnInit {
  private readonly skillService = inject(SkillService);
  private readonly requestService = inject(SessionRequestService);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly state = inject(CampusStateService);

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }

    // Charge uniquement les données autorisées pour le rôle connecté
    const requests$ =
      user.role === 'admin'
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
        },
        error: () => {
          // L'erreur détaillée est affichée dans la page active si JSON Server est coupé
        },
      });
  }
}
