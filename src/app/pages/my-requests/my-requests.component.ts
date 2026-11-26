import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { REQUEST_STATUSES, RequestStatus } from '../../models/session-request.model';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

// Page réservée aux étudiants : consultation uniquement de leurs propres demandes
@Component({
  selector: 'app-my-requests',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent],
  templateUrl: './my-requests.component.html',
})
export class MyRequestsComponent implements OnInit {
  private readonly requestService = inject(SessionRequestService);
  private readonly destroyRef = inject(DestroyRef);
  readonly state = inject(CampusStateService);

  readonly statuses = REQUEST_STATUSES;
  readonly selectedStatus = signal<'ALL' | RequestStatus>('ALL');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly filteredRequests = computed(() => {
    const status = this.selectedStatus();
    const sorted = [...this.state.requests()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return status === 'ALL' ? sorted : sorted.filter((req) => req.status === status);
  });

  ngOnInit(): void {
    this.loadMyRequests();
  }

  loadMyRequests(): void {
    this.loading.set(true);
    this.error.set(null);
    this.requestService
      .getMyRequests()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (requests) => {
          this.state.setRequests(requests);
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
      return this.state.requests().length;
    }
    return this.state.requests().filter((req) => req.status === status).length;
  }
}
