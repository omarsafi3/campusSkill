import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { SKILL_CATEGORIES, SKILL_LEVELS, Skill } from '../../models/skill.model';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';
import { SkillService } from '../../services/skill.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { SkillCardComponent } from '../../shared/components/skill-card/skill-card.component';

// Page catalogue des compétences avec recherche RxJS et filtres par catégorie/niveau
@Component({
  selector: 'app-skill-list',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SkillCardComponent, ConfirmDialogComponent],
  templateUrl: './skill-list.component.html',
})
export class SkillListComponent implements OnInit {
  private readonly skillService = inject(SkillService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly state = inject(CampusStateService);

  readonly categories = SKILL_CATEGORIES;
  readonly levels = SKILL_LEVELS;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly selectedCategory = signal<string>('ALL');
  readonly selectedLevel = signal<string>('ALL');
  readonly activeSearchTerm = signal('');
  readonly searchResults = signal<Skill[] | null>(null);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly skillToDelete = signal<Skill | null>(null);

  // Combine la source (toutes les compétences ou résultats ?q=) avec les filtres locaux
  readonly filteredSkills = computed(() => {
    const base =
      this.activeSearchTerm().trim().length > 0 && this.searchResults() !== null
        ? this.searchResults()!
        : this.state.skills();

    const category = this.selectedCategory();
    const level = this.selectedLevel();

    return base.filter((skill) => {
      const matchCat = category === 'ALL' || skill.category === category;
      const matchLevel = level === 'ALL' || skill.level === level;
      return matchCat && matchLevel;
    });
  });

  ngOnInit(): void {
    this.loadSkills();
    this.listenToSearch();
  }

  loadSkills(): void {
    this.loading.set(true);
    this.error.set(null);
    this.skillService
      .getSkills()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (skills) => {
          this.state.setSkills(skills);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  private listenToSearch(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((term) => {
          this.activeSearchTerm.set(term);
          if (!term.trim()) {
            this.searchResults.set(null);
            return this.skillService.getSkills();
          }
          this.loading.set(true);
          return this.skillService.searchSkills(term);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (skills) => {
          if (this.activeSearchTerm().trim()) {
            this.searchResults.set(skills);
          } else {
            this.state.setSkills(skills);
          }
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  onCategoryChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedCategory.set(value);
  }

  onLevelChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedLevel.set(value);
  }

  resetFilters(): void {
    this.searchControl.setValue('');
    this.activeSearchTerm.set('');
    this.searchResults.set(null);
    this.selectedCategory.set('ALL');
    this.selectedLevel.set('ALL');
  }

  onViewDetails(skillId: number): void {
    this.router.navigate(['/skills', skillId]);
  }

  askDelete(skill: Skill): void {
    this.skillToDelete.set(skill);
  }

  cancelDelete(): void {
    this.skillToDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.skillToDelete();
    if (!target) {
      return;
    }
    this.skillToDelete.set(null);

    this.skillService
      .deleteSkill(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.state.removeSkill(target.id);
          if (this.searchResults() !== null) {
            this.searchResults.update((list) =>
              list ? list.filter((s) => s.id !== target.id) : null,
            );
          }
          this.state.notify(`Compétence « ${target.title} » supprimée.`);
        },
        error: (err: Error) => {
          this.state.notify(err.message, 'error');
        },
      });
  }
}
