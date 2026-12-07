import { Component, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, TitleCasePipe, UpperCasePipe } from '@angular/common';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap, throwError } from 'rxjs';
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
import {
  NewReviewPayload,
  ReviewSectionComponent,
} from '../../shared/components/review-section/review-section.component';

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
  readonly skill = signal<Skill | null>(null);
  readonly reviews = signal<Review[]>([]);
  readonly skillRequests = signal<SessionRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly submittingRequest = signal(false);
  readonly requestError = signal<string | null>(null);
  readonly submittingReview = signal(false);
  deleteModalOpen = false;

  readonly minDate = new Date().toISOString().slice(0, 10);

  // Formulaire réactif pour demander une séance de mentorat
  readonly requestForm = new FormGroup({
    studentName: new FormControl('', [Validators.required, Validators.minLength(2)]),
    studentEmail: new FormControl('', [Validators.required, Validators.email]),
    preferredDate: new FormControl('', [Validators.required, futureOrTodayDateValidator]),
    message: new FormControl('', [Validators.required, Validators.minLength(10)]),
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private skillService: SkillService,
    private requestService: SessionRequestService,
    private reviewService: ReviewService,
    public auth: AuthService,
    public state: CampusStateService,
  ) {}

  // Une évaluation est autorisée uniquement s'il existe une séance "Terminée"
  get hasCompletedSession(): boolean {
    return this.skillRequests().some((req) => req.status === 'Terminée');
  }

  // Seul le propriétaire peut modifier/supprimer cette compétence
  get canManageCurrentSkill(): boolean {
    const current = this.skill();
    return current ? this.auth.canManageSkill(current) : false;
  }

  get isOwner(): boolean {
    return this.canManageCurrentSkill;
  }

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      this.requestForm.patchValue({
        studentName: user.name,
        studentEmail: user.email,
      });
    }

    this.route.params.subscribe((params) => {
      const id = Number(params['id']);
      this.loading.set(true);
      this.error.set(null);
      this.loadSkill(id);
      this.loadReviews(id);
      this.loadRequests(id);
    });
  }

  loadSkill(id: number): void {
    this.skillService.getSkillById(id).subscribe({
      next: (skill) => {
        this.skill.set(skill);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  loadReviews(id: number): void {
    this.reviewService.getReviewsBySkill(id).subscribe({
      next: (reviews) => this.reviews.set(reviews),
      error: () => this.reviews.set([]),
    });
  }

  loadRequests(id: number): void {
    this.requestService.getRequestsBySkill(id).subscribe({
      next: (requests) => this.skillRequests.set(requests),
      error: () => this.skillRequests.set([]),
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
    const studentName = this.requestForm.value.studentName ?? '';
    const studentEmail = this.requestForm.value.studentEmail ?? '';
    const preferredDate = this.requestForm.value.preferredDate ?? '';
    const message = this.requestForm.value.message ?? '';

    const newRequest: Omit<SessionRequest, 'id'> = {
      userId: user.id,
      mentorId: currentSkill.userId,
      skillId: currentSkill.id,
      skillTitle: currentSkill.title,
      studentName: studentName.trim(),
      studentEmail: studentEmail.trim(),
      preferredDate,
      message: message.trim(),
      status: 'En attente',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    // Vérifie le créneau puis crée la demande en chaîne avec switchMap
    this.requestService
      .checkAvailability(currentSkill.id, preferredDate)
      .pipe(
        switchMap((isAvailable) => {
          if (!isAvailable) {
            return throwError(
              () =>
                new Error(
                  'Une demande est déjà enregistrée pour cette compétence à cette date. Choisissez un autre créneau.',
                ),
            );
          }
          return this.requestService.addRequest(newRequest);
        }),
      )
      .subscribe({
        next: (created) => {
          this.skillRequests.update((list) => [...list, created]);
          this.state.addSentRequest(created);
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

    this.reviewService.addReview(newReview).subscribe({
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

  private recalculateSkillRating(skillId: number, reviews: Review[]): void {
    const avg =
      reviews.length > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
        : 0;

    this.skillService.updateSkillRating(skillId, avg).subscribe({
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
    this.deleteModalOpen = false;

    this.skillService.deleteSkill(currentSkill.id).subscribe({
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
