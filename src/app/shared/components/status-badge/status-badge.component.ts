import { Component, Input } from '@angular/core';
import { RequestStatus } from '../../../models/session-request.model';
import { StatusBadgeDirective } from '../../../directives/status-badge.directive';

// Composant badge léger utilisant la directive appStatusBadge et @switch
@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [StatusBadgeDirective],
  template: `
    <span [appStatusBadge]="status">
      @switch (status) {
        @case ('En attente') {
          <span class="h-1.5 w-1.5 rounded-full bg-amber-600" aria-hidden="true"></span>
        }
        @case ('Validée') {
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true"></span>
        }
        @case ('Refusée') {
          <span class="h-1.5 w-1.5 rounded-full bg-rose-600" aria-hidden="true"></span>
        }
        @case ('Terminée') {
          <span class="h-1.5 w-1.5 rounded-full bg-sky-600" aria-hidden="true"></span>
        }
      }
      <span>{{ status }}</span>
    </span>
  `,
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: RequestStatus;
}
