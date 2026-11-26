import { Component, EventEmitter, Input, Output } from '@angular/core';

// Boîte de dialogue modale réutilisable pour confirmer une suppression
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  templateUrl: './confirm-dialog.component.html',
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirmer la suppression';
  @Input() message = 'Cette action est définitive. Voulez-vous continuer ?';
  @Input() confirmLabel = 'Supprimer';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
