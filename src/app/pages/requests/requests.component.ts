import { Component, OnInit, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StatusBadgeDirective } from '../../directives/status-badge.directive';
import { REQUEST_STATUSES, RequestStatus, SessionRequest } from '../../models/session-request.model';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';

// Page unique des demandes : onglet Demandes reçues (Mentor) et onglet Mes demandes envoyées
@Component({
  selector: 'app-requests',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe, TitleCasePipe, StatusBadgeDirective],
  templateUrl: './requests.component.html',
})
export class RequestsComponent implements OnInit {
  readonly statuses = REQUEST_STATUSES;
  readonly activeTab = signal<'received' | 'sent'>('received');
  selectedStatus: 'ALL' | RequestStatus = 'ALL';

  readonly loading = signal(false);
  readonly error = signal('');
  readonly updatingId = signal<number | null>(null);

  constructor(
    private requestService: SessionRequestService,
    public state: CampusStateService,
  ) {}

  get currentRequests(): SessionRequest[] {
    return this.activeTab() === 'received'
      ? this.state.receivedRequests()
      : this.state.sentRequests();
  }

  get filteredRequests(): SessionRequest[] {
    const sorted = [...this.currentRequests].sort((a, b) =>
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
    this.error.set('');

    this.requestService.getReceivedRequests().subscribe({
      next: (received) => {
        this.state.setReceivedRequests(received);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });

    this.requestService.getMyRequests().subscribe({
      next: (sent) => this.state.setSentRequests(sent),
      error: (err: Error) => this.error.set(err.message),
    });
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

  deleteRequest(req: SessionRequest): void {
    if (!window.confirm(`Supprimer la demande de ${req.studentName} pour « ${req.skillTitle} » ?`)) {
      return;
    }

    this.requestService.deleteRequest(req.id).subscribe({
      next: () => {
        this.state.removeReceivedRequest(req.id);
        this.state.notify(`Demande de ${req.studentName} supprimée.`, 'info');
      },
      error: (err: Error) => {
        this.state.notify(err.message, 'error');
      },
    });
  }
}
