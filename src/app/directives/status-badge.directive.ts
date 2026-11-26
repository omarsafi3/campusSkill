import { Directive, HostBinding, Input } from '@angular/core';
import { RequestStatus } from '../models/session-request.model';

// Directive d'attribut Standalone qui applique la couleur adaptée au statut d'une demande
@Directive({
  selector: '[appStatusBadge]',
  standalone: true,
})
export class StatusBadgeDirective {
  @Input('appStatusBadge') status: RequestStatus = 'En attente';

  @HostBinding('class')
  get badgeClasses(): string {
    const base =
      'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap';

    switch (this.status) {
      case 'En attente':
        return `${base} bg-amber-50 text-amber-800 border-amber-200`;
      case 'Validée':
        return `${base} bg-emerald-50 text-emerald-800 border-emerald-200`;
      case 'Refusée':
        return `${base} bg-rose-50 text-rose-800 border-rose-200`;
      case 'Terminée':
        return `${base} bg-sky-50 text-sky-800 border-sky-200`;
    }
  }
}
