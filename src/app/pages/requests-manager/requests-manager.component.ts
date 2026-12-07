import { Component, OnInit, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatusBadgeDirective } from '../../directives/status-badge.directive';
import { REQUEST_STATUSES, RequestStatus, SessionRequest } from '../../models/session-request.model';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

// Page mentor (/received-requests) : gestion des demandes reçues sur ses propres compétences
@Component({
  selector: 'app-requests-manager',
  standalone: true,
  imports: [RouterLink, DatePipe, TitleCasePipe, StatusBadgeDirective, ConfirmDialogComponent],
  templateUrl: './requests-manager.component.html',
})
export class RequestsManagerComponent implements OnInit {
  readonly statuses = REQUEST_STATUSES;
  selectedStatus: 'ALL' | RequestStatus = 'ALL';
  requestToDelete: SessionRequest | null = null;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly updatingId = signal<number | null>(null);

  constructor(
    private requestService: SessionRequestService,
    public state: CampusStateService,
  ) {}

  get filteredRequests(): SessionRequest[] {
    const sorted = [...this.state.receivedRequests()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return this.selectedStatus === 'ALL'
      ? sorted
      : sorted.filter((req) => req.status === this.selectedStatus);
  }

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading.set(true);
    this.error.set(null);
    this.requestService.getReceivedRequests().subscribe({
      next: (requests) => {
        this.state.setReceivedRequests(requests);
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
      return this.state.receivedRequests().length;
    }
    return this.state.receivedRequests().filter((req) => req.status === status).length;
  }

  changeStatus(req: SessionRequest, newStatus: RequestStatus): void {
    this.updatingId.set(req.id);
    this.requestService.updateRequestStatus(req.id, newStatus).subscribe({
      next: (updated) => {
        this.state.updateReceivedRequest(updated);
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
    this.requestToDelete = req;
  }

  cancelDelete(): void {
    this.requestToDelete = null;
  }

  confirmDelete(): void {
    const target = this.requestToDelete;
    if (!target) {
      return;
    }
    this.requestToDelete = null;

    this.requestService.deleteRequest(target.id).subscribe({
      next: () => {
        this.state.removeReceivedRequest(target.id);
        this.state.notify(`Demande de ${target.studentName} supprimée.`, 'info');
      },
      error: (err: Error) => {
        this.state.notify(err.message, 'error');
      },
    });
  }
}
