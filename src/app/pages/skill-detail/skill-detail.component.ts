import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, switchMap } from 'rxjs';
import { Review } from '../../models/review.model';
import { SessionRequest } from '../../models/session-request.model';
import { Skill } from '../../models/skill.model';
import { RatingStarsPipe } from '../../pipes/rating-stars.pipe';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';
import { ReviewService } from '../../services/review.service';
import { SessionRequestService } from '../../services/session-request.service';
import { SkillService } from '../../services/skill.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { NewReviewPayload, ReviewSectionComponent } from '../review-section/review-section.component';

// Validateur personnalisé : vérifie que la date souhaitée n'est pas antérieure à aujourd'hui
export function futureOrTodayDateValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value as string;
  if (!value) {
    return null;
  }
  const today = new Date().toISOString().slice(0, 10);
  return value < today ? { pastDate: true } : null;
}

// Page de détail d'une compétence : infos mentor, demande de séance et avis imbriqués
@Component({
  selector: 'app-skill-detail',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NgClass,
    DatePipe,
    DecimalPipe,
    TitleCasePipe,
    UpperCasePipe,
    RatingStarsPipe,
    ReviewSectionComponent,
    ConfirmDialogComponent,
  ],
  templateUrl: './skill-detail.component.html',
})
export class SkillDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly skillService = inject(SkillService);
  private readonly requestService = inject(SessionRequestService);
  private readonly reviewService = inject(ReviewService);
  readonly auth = inject(AuthService);
  readonly state = inject(CampusStateService);

  readonly skill = signal<Skill | null>(null);
  readonly reviews = signal<Review[]>([]);
  readonly skillRequests = signal<SessionRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly submittingRequest = signal(false);
  readonly requestError = signal<string | null>(null);
  readonly submittingReview = signal(false);
  readonly deleteModalOpen = signal(false);

  // Une évaluation est autorisée uniquement s'il existe une séance "Terminée"
  readonly hasCompletedSession = computed(() =>
    this.skillRequests().some((req) => req.status === 'Terminée'),
  );

  // Seul le propriétaire ou l'admin peut modifier/supprimer cette compétence
  readonly canManageCurrentSkill = computed(() => {
    const current = this.skill();
    return current ? this.auth.canManageSkill(current) : false;
  });

  readonly minDate = new Date().toISOString().slice(0, 10);

  // Formulaire réactif pour demander une séance de mentorat
  readonly requestForm = new FormGroup({
    studentName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    studentEmail: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    preferredDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, futureOrTodayDateValidator],
    }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10)],
    }),
  });

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      this.requestForm.patchValue({
        studentName: user.name,
        studentEmail: user.email,
      });
    }

    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = Number(params.get('id'));
          this.loading.set(true);
          this.error.set(null);
          return forkJoin({
            skill: this.skillService.getSkillById(id),
            reviews: this.reviewService.getReviewsBySkill(id),
            requests: this.requestService.getRequestsBySkill(id),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ skill, reviews, requests }) => {
          this.skill.set(skill);
          this.reviews.set(reviews);
          this.skillRequests.set(requests);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  submitSessionRequest(): void {
    const currentSkill = this.skill();
    const user = this.auth.currentUser();
    if (!currentSkill || !currentSkill.available || !user) {
      return;
    }
    this.requestForm.markAllAsTouched();
    if (this.requestForm.invalid || this.submittingRequest()) {
      return;
    }

    this.submittingRequest.set(true);
    this.requestError.set(null);
    const { studentName, studentEmail, preferredDate, message } = this.requestForm.getRawValue();

    // 1. Vérifier la disponibilité du créneau avant d'enregistrer
    this.requestService
      .checkAvailability(currentSkill.id, preferredDate)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (isAvailable) => {
          if (!isAvailable) {
            this.submittingRequest.set(false);
            this.requestError.set(
              'Une demande est déjà enregistrée pour cette compétence à cette date. Choisissez un autre créneau.',
            );
            return;
          }

          const newRequest: Omit<SessionRequest, 'id'> = {
            userId: user.id,
            skillId: currentSkill.id,
            skillTitle: currentSkill.title,
            studentName: studentName.trim(),
            studentEmail: studentEmail.trim(),
            preferredDate,
            message: message.trim(),
            status: 'En attente',
            createdAt: new Date().toISOString().slice(0, 10),
          };

          this.requestService
            .addRequest(newRequest)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: (created) => {
                this.skillRequests.update((list) => [...list, created]);
                this.state.addRequest(created);
                this.submittingRequest.set(false);
                this.requestForm.reset({
                  studentName: user.name,
                  studentEmail: user.email,
                  preferredDate: '',
                  message: '',
                });
                this.state.notify('Demande de séance envoyée avec succès.');
              },
              error: (err: Error) => {
                this.submittingRequest.set(false);
                this.requestError.set(err.message);
              },
            });
        },
        error: (err: Error) => {
          this.submittingRequest.set(false);
          this.requestError.set(err.message);
        },
      });
  }

  onReviewAdded(payload: NewReviewPayload): void {
    const currentSkill = this.skill();
    if (!currentSkill) {
      return;
    }
    this.submittingReview.set(true);

    const newReview: Omit<Review, 'id'> = {
      skillId: currentSkill.id,
      authorName: payload.authorName,
      rating: payload.rating,
      comment: payload.comment,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    this.reviewService
      .addReview(newReview)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          const updatedReviews = [...this.reviews(), created];
          this.reviews.set(updatedReviews);
          this.recalculateSkillRating(currentSkill.id, updatedReviews);
          this.submittingReview.set(false);
          this.state.notify('Votre évaluation a été publiée.');
        },
        error: (err: Error) => {
          this.submittingReview.set(false);
          this.state.notify(err.message, 'error');
        },
      });
  }

  onReviewDeleted(reviewId: number): void {
    const currentSkill = this.skill();
    if (!currentSkill) {
      return;
    }

    this.reviewService
      .deleteReview(reviewId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const updatedReviews = this.reviews().filter((r) => r.id !== reviewId);
          this.reviews.set(updatedReviews);
          this.recalculateSkillRating(currentSkill.id, updatedReviews);
          this.state.notify('Évaluation supprimée.', 'info');
        },
        error: (err: Error) => {
          this.state.notify(err.message, 'error');
        },
      });
  }

  private recalculateSkillRating(skillId: number, reviews: Review[]): void {
    const avg =
      reviews.length > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
        : 0;

    this.skillService
      .updateSkillRating(skillId, avg)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedSkill) => {
          this.skill.set(updatedSkill);
          this.state.updateSkill(updatedSkill);
        },
      });
  }

  confirmDeleteSkill(): void {
    const currentSkill = this.skill();
    if (!currentSkill) {
      return;
    }
    this.deleteModalOpen.set(false);

    this.skillService
      .deleteSkill(currentSkill.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.state.removeSkill(currentSkill.id);
          this.state.notify(`Compétence « ${currentSkill.title} » supprimée.`);
          this.router.navigate(['/skills']);
        },
        error: (err: Error) => {
          this.state.notify(err.message, 'error');
        },
      });
  }
}
