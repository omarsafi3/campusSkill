import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Review } from '../../models/review.model';
import { Skill } from '../../models/skill.model';
import { RatingStarsPipe } from '../../pipes/rating-stars.pipe';
import { CampusStateService } from '../../services/campus-state.service';
import { ReviewService } from '../../services/review.service';
import { SkillService } from '../../services/skill.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

// Page réservée à l'administrateur : consultation et modération de tous les avis
@Component({
  selector: 'app-admin-reviews',
  standalone: true,
  imports: [RouterLink, DatePipe, TitleCasePipe, RatingStarsPipe, ConfirmDialogComponent],
  templateUrl: './admin-reviews.component.html',
})
export class AdminReviewsComponent implements OnInit {
  private readonly reviewService = inject(ReviewService);
  private readonly skillService = inject(SkillService);
  private readonly state = inject(CampusStateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly reviews = signal<Review[]>([]);
  readonly skillsMap = signal<Record<number, Skill>>({});
  readonly selectedSkillId = signal<string>('ALL');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly reviewToDelete = signal<Review | null>(null);

  readonly skillsList = computed(() => Object.values(this.skillsMap()));

  readonly filteredReviews = computed(() => {
    const filterId = this.selectedSkillId();
    const list = [...this.reviews()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return filterId === 'ALL' ? list : list.filter((r) => r.skillId === Number(filterId));
  });

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      reviews: this.reviewService.getAllReviews(),
      skills: this.skillService.getSkills(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ reviews, skills }) => {
          this.reviews.set(reviews);
          const map: Record<number, Skill> = {};
          for (const s of skills) {
            map[s.id] = s;
          }
          this.skillsMap.set(map);
          this.state.setSkills(skills);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  onSkillFilterChange(event: Event): void {
    this.selectedSkillId.set((event.target as HTMLSelectElement).value);
  }

  getSkillTitle(skillId: number): string {
    return this.skillsMap()[skillId]?.title ?? `Compétence #${skillId}`;
  }

  askDelete(review: Review): void {
    this.reviewToDelete.set(review);
  }

  cancelDelete(): void {
    this.reviewToDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.reviewToDelete();
    if (!target) {
      return;
    }
    this.reviewToDelete.set(null);

    this.reviewService
      .deleteReview(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const remaining = this.reviews().filter((r) => r.id !== target.id);
          this.reviews.set(remaining);

          const skillReviews = remaining.filter((r) => r.skillId === target.skillId);
          const avg =
            skillReviews.length > 0
              ? Math.round(
                  (skillReviews.reduce((sum, r) => sum + r.rating, 0) / skillReviews.length) * 10,
                ) / 10
              : 0;

          this.skillService
            .updateSkillRating(target.skillId, avg)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: (updatedSkill) => {
                this.state.updateSkill(updatedSkill);
              },
            });

          this.state.notify(`Avis de ${target.authorName} supprimé.`, 'info');
        },
        error: (err: Error) => {
          this.state.notify(err.message, 'error');
        },
      });
  }
}
