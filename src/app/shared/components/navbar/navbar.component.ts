import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CampusStateService } from '../../../services/campus-state.service';

// Barre de navigation étudiante avec compteur Signal des demandes reçues en attente
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  mobileMenuOpen = false;

  constructor(
    public auth: AuthService,
    public state: CampusStateService,
  ) {}

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }

  onLogout(): void {
    this.closeMobileMenu();
    this.auth.logout();
  }
}
