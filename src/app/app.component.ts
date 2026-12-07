import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { CampusStateService } from './services/campus-state.service';
import { SessionRequestService } from './services/session-request.service';
import { SkillService } from './services/skill.service';
import { NavbarComponent } from './shared/components/navbar/navbar.component';

// Composant racine Standalone : barre de navigation, toast global et RouterOutlet
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  styleUrl: './app.component.css',
  templateUrl: './app.component.html',
})
export class App implements OnInit {
  constructor(
    private skillService: SkillService,
    private requestService: SessionRequestService,
    public auth: AuthService,
    public state: CampusStateService,
  ) {}

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }

    // Charge les compétences, les demandes envoyées et les demandes reçues de l'étudiant connecté
    this.skillService.getSkills().subscribe({
      next: (skills) => {
        this.state.setSkills(skills);
      },
      error: () => {
        // L'erreur détaillée est affichée dans la page active si JSON Server est coupé
      },
    });

    this.requestService.getMyRequests().subscribe({
      next: (requests) => {
        this.state.setSentRequests(requests);
      },
      error: () => {
        // L'erreur détaillée est affichée dans la page active si JSON Server est coupé
      },
    });

    this.requestService.getReceivedRequests().subscribe({
      next: (requests) => {
        this.state.setReceivedRequests(requests);
      },
      error: () => {
        // L'erreur détaillée est affichée dans la page active si JSON Server est coupé
      },
    });
  }
}
