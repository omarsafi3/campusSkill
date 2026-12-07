import { Component, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatusBadgeDirective } from '../../directives/status-badge.directive';
import { REQUEST_STATUSES, RequestStatus, SessionRequest } from '../../models/session-request.model';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';

// Page des demandes envoyées par l'étudiant connecté (userId === currentUser.id)
@Component({
  selector: 'app-my-requests',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeDirective],
  templateUrl: './my-requests.component.html',
})
export class MyRequestsComponent implements OnInit {
  readonly statuses = REQUEST_STATUSES;
  selectedStatus: 'ALL' | RequestStatus = 'ALL';

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor(
    private requestService: SessionRequestService,
    public state: CampusStateService,
  ) {}

  get filteredRequests(): SessionRequest[] {
    const sorted = [...this.state.sentRequests()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return this.selectedStatus === 'ALL'
      ? sorted
      : sorted.filter((req) => req.status === this.selectedStatus);
  }

  ngOnInit(): void {
    this.loadMyRequests();
  }

  loadMyRequests(): void {
    this.loading.set(true);
    this.error.set(null);
    this.requestService.getMyRequests().subscribe({
      next: (requests) => {
        this.state.setSentRequests(requests);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  countByStatus(status: 'ALL' | RequestStatus): number {
    if (status === 'ALL') {
      return this.state.sentRequests().length;
    }
    return this.state.sentRequests().filter((req) => req.status === status).length;
  }
}
