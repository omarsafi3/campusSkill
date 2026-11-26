import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, NgStyle, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Skill } from '../../../models/skill.model';
import { RatingStarsPipe } from '../../../pipes/rating-stars.pipe';
import { TruncatePipe } from '../../../pipes/truncate.pipe';

// Composant enfant réutilisable affichant le résumé d'une compétence
@Component({
  selector: 'app-skill-card',
  standalone: true,
  imports: [
    RouterLink,
    NgClass,
    NgStyle,
    DatePipe,
    DecimalPipe,
    TitleCasePipe,
    UpperCasePipe,
    RatingStarsPipe,
    TruncatePipe,
  ],
  templateUrl: './skill-card.component.html',
})
export class SkillCardComponent {
  @Input({ required: true }) skill!: Skill;
  @Input() canManage = false;
  @Input() isOwner = false;

  @Output() viewDetails = new EventEmitter<number>();
  @Output() deleteRequested = new EventEmitter<Skill>();

  getLevelClasses(): string {
    switch (this.skill.level) {
      case 'Débutant':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Intermédiaire':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'Avancé':
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  }
}
