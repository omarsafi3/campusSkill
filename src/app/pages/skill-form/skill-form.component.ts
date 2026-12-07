import { Component, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  Skill,
  SkillCategory,
  SkillLevel,
} from '../../models/skill.model';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';
import { SkillService } from '../../services/skill.service';

// Validateur personnalisé : refuse un champ composé uniquement d'espaces
export function noBlankTextValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value as string;
  if (!value) {
    return null;
  }
  return value.trim().length === 0 ? { blankText: true } : null;
}

// Validateur personnalisé : la durée doit être un multiple de 15 minutes (ex. 30, 45, 60)
export function multipleOfFifteenValidator(control: AbstractControl): ValidationErrors | null {
  const value = Number(control.value);
  if (!control.value && control.value !== 0) {
    return null;
  }
  if (Number.isNaN(value) || value % 15 !== 0) {
    return { notMultipleOfFifteen: true };
  }
  return null;
}

// Formulaire réactif unique gérant l'ajout (/skills/new) et la modification (/skills/edit/:id)
@Component({
  selector: 'app-skill-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './skill-form.component.html',
})
export class SkillFormComponent implements OnInit {
  readonly categories = SKILL_CATEGORIES;
  readonly levels = SKILL_LEVELS;

  readonly editSkillId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly skillForm = new FormGroup({
    title: new FormControl('', [
      Validators.required,
      Validators.minLength(4),
      noBlankTextValidator,
    ]),
    category: new FormControl<SkillCategory>('Programmation', [Validators.required]),
    level: new FormControl<SkillLevel>('Débutant', [Validators.required]),
    mentorName: new FormControl('', [
      Validators.required,
      Validators.minLength(2),
      noBlankTextValidator,
    ]),
    mentorEmail: new FormControl('', [Validators.required, Validators.email]),
    description: new FormControl('', [
      Validators.required,
      Validators.minLength(20),
      noBlankTextValidator,
    ]),
    durationMinutes: new FormControl(60, [
      Validators.required,
      Validators.min(15),
      Validators.max(180),
      multipleOfFifteenValidator,
    ]),
    available: new FormControl(true),
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private skillService: SkillService,
    public auth: AuthService,
    public state: CampusStateService,
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      if (params['id']) {
        const id = Number(params['id']);
        this.editSkillId.set(id);
        this.loadSkillForEdit(id);
      } else {
        this.editSkillId.set(null);
        const user = this.auth.currentUser();
        if (user) {
          this.skillForm.patchValue({
            mentorName: user.name,
            mentorEmail: user.email,
          });
        }
      }
    });
  }

  private loadSkillForEdit(id: number): void {
    this.loading.set(true);
    this.skillService.getSkillById(id).subscribe({
      next: (skill) => {
        // Contrôle d'accès propriétaire avant d'afficher le formulaire d'édition
        if (!this.auth.canManageSkill(skill)) {
          this.loading.set(false);
          this.state.notify(
            'Accès refusé : vous ne pouvez modifier que vos propres compétences.',
            'error',
          );
          this.router.navigate(['/skills']);
          return;
        }

        this.skillForm.patchValue({
          title: skill.title,
          category: skill.category,
          level: skill.level,
          mentorName: skill.mentorName,
          mentorEmail: skill.mentorEmail,
          description: skill.description,
          durationMinutes: skill.durationMinutes,
          available: skill.available,
        });
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  onSubmit(): void {
    this.skillForm.markAllAsTouched();
    if (this.skillForm.invalid || this.saving()) {
      return;
    }

    const user = this.auth.currentUser();
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    const formValue = this.skillForm.value;
    const cleanPayload = {
      title: (formValue.title ?? '').trim(),
      category: formValue.category ?? 'Programmation',
      level: formValue.level ?? 'Débutant',
      mentorName: (formValue.mentorName ?? '').trim(),
      mentorEmail: (formValue.mentorEmail ?? '').trim(),
      description: (formValue.description ?? '').trim(),
      durationMinutes: Number(formValue.durationMinutes ?? 60),
      available: Boolean(formValue.available),
    };

    const currentId = this.editSkillId();
    if (currentId !== null) {
      this.skillService.updateSkill(currentId, cleanPayload).subscribe({
        next: (updated) => {
          this.state.updateSkill(updated);
          this.saving.set(false);
          this.state.notify('Compétence mise à jour.');
          this.router.navigate(['/skills', updated.id]);
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.error.set(err.message);
        },
      });
    } else {
      const newSkill: Omit<Skill, 'id'> = {
        ...cleanPayload,
        userId: user.id,
        rating: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      this.skillService.addSkill(newSkill).subscribe({
        next: (created) => {
          this.state.addSkill(created);
          this.saving.set(false);
          this.state.notify('Nouvelle compétence publiée.');
          this.router.navigate(['/skills', created.id]);
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.error.set(err.message);
        },
      });
    }
  }
}
