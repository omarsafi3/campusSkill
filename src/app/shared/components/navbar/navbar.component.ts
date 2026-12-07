import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CampusStateService } from '../../../services/campus-state.service';

// Barre de navigation étudiante avec badge Signal des demandes reçues en attente
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  constructor(
    public auth: AuthService,
    public state: CampusStateService,
  ) {}

  onLogout(): void {
    this.auth.logout();
  }
}
