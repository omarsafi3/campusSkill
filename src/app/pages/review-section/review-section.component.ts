import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Review } from '../../models/review.model';
import { RatingStarsPipe } from '../../pipes/rating-stars.pipe';

export interface NewReviewPayload {
  authorName: string;
  rating: number;
  comment: string;
}

// Composant imbriqué dans SkillDetailComponent utilisant FormsModule et [(ngModel)]
@Component({
  selector: 'app-review-section',
  standalone: true,
  imports: [FormsModule, DatePipe, TitleCasePipe, RatingStarsPipe],
  templateUrl: './review-section.component.html',
})
export class ReviewSectionComponent implements OnChanges {
  @Input({ required: true }) skillId!: number;
  @Input() reviews: Review[] = [];
  @Input() canReview = false;
  @Input() canDelete = false;
  @Input() defaultAuthorName = '';
  @Input() submitting = false;

  @Output() reviewAdded = new EventEmitter<NewReviewPayload>();
  @Output() reviewDeleted = new EventEmitter<number>();

  // Champs liés en Two-Way Data Binding [(ngModel)]
  authorName = '';
  rating = 5;
  comment = '';

  readonly ratingOptions = [5, 4, 3, 2, 1];

  ngOnChanges(): void {
    if (!this.authorName && this.defaultAuthorName) {
      this.authorName = this.defaultAuthorName;
    }
  }

  onSubmit(form: NgForm): void {
    if (!this.canReview || form.invalid || this.submitting) {
      return;
    }
    const cleanAuthor = this.authorName.trim();
    const cleanComment = this.comment.trim();
    if (cleanAuthor.length < 2 || cleanComment.length < 5) {
      return;
    }

    this.reviewAdded.emit({
      authorName: cleanAuthor,
      rating: Number(this.rating),
      comment: cleanComment,
    });

    form.resetForm({
      authorName: this.defaultAuthorName,
      rating: 5,
      comment: '',
    });
  }
}
