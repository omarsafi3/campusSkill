import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { CampusStateService } from './services/campus-state.service';
import { NavbarComponent } from './shared/components/navbar/navbar.component';

// Composant racine Standalone : barre de navigation, toast global et RouterOutlet
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  styleUrl: './app.component.css',
  templateUrl: './app.component.html',
})
export class App {
  constructor(
    public auth: AuthService,
    public state: CampusStateService,
  ) {}
}
