import { Component, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CampusStateService } from '../../../services/campus-state.service';
import { SessionRequestService } from '../../../services/session-request.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent implements OnInit {
  constructor(
    public auth: AuthService,
    public state: CampusStateService,
    private requestService: SessionRequestService,
  ) {}

  ngOnInit(): void {
    this.requestService.getReceivedRequests().subscribe({
      next: (requests) => this.state.setReceivedRequests(requests),
      error: () => {},
    });
  }

  onLogout(): void {
    this.auth.logout();
  }
}