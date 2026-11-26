import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { REQUEST_STATUSES, RequestStatus, SessionRequest } from '../../models/session-request.model';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

// Page de gestion des demandes de séances (validation, refus, clôture, suppression)
@Component({
  selector: 'app-requests-manager',
  standalone: true,
  imports: [RouterLink, DatePipe, TitleCasePipe, StatusBadgeComponent, ConfirmDialogComponent],
  templateUrl: './requests-manager.component.html',
})
export class RequestsManagerComponent implements OnInit {
  private readonly requestService = inject(SessionRequestService);
  private readonly destroyRef = inject(DestroyRef);
  readonly state = inject(CampusStateService);

  readonly statuses = REQUEST_STATUSES;
  readonly selectedStatus = signal<'ALL' | RequestStatus>('ALL');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly updatingId = signal<number | null>(null);
  readonly requestToDelete = signal<SessionRequest | null>(null);

  readonly filteredRequests = computed(() => {
    const status = this.selectedStatus();
    const sorted = [...this.state.requests()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return status === 'ALL' ? sorted : sorted.filter((req) => req.status === status);
  });

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading.set(true);
    this.error.set(null);
    this.requestService
      .getRequests()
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

  changeStatus(req: SessionRequest, newStatus: RequestStatus): void {
    this.updatingId.set(req.id);
    this.requestService
      .updateRequestStatus(req.id, newStatus)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.state.updateRequest(updated);
          this.updatingId.set(null);
          this.state.notify(`Demande de ${req.studentName} passée au statut « ${newStatus} ».`);
        },
        error: (err: Error) => {
          this.updatingId.set(null);
          this.state.notify(err.message, 'error');
        },
      });
  }

  askDelete(req: SessionRequest): void {
    this.requestToDelete.set(req);
  }

  cancelDelete(): void {
    this.requestToDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.requestToDelete();
    if (!target) {
      return;
    }
    this.requestToDelete.set(null);

    this.requestService
      .deleteRequest(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.state.removeRequest(target.id);
          this.state.notify(`Demande de ${target.studentName} supprimée.`, 'info');
        },
        error: (err: Error) => {
          this.state.notify(err.message, 'error');
        },
      });
  }
}
