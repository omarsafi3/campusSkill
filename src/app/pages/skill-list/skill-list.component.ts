import { Component, OnInit, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, of, switchMap } from 'rxjs';
import { SKILL_CATEGORIES, SKILL_LEVELS, Skill } from '../../models/skill.model';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';
import { SkillService } from '../../services/skill.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { SkillCardComponent } from '../../shared/components/skill-card/skill-card.component';

// Page catalogue des compétences avec recherche RxJS et filtres [(ngModel)]
@Component({
  selector: 'app-skill-list',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, SkillCardComponent, ConfirmDialogComponent],
  templateUrl: './skill-list.component.html',
})
export class SkillListComponent implements OnInit {
  readonly categories = SKILL_CATEGORIES;
  readonly levels = SKILL_LEVELS;

  readonly searchControl = new FormControl('');
  selectedCategory = 'ALL';
  selectedLevel = 'ALL';
  skillToDelete: Skill | null = null;

  readonly activeSearchTerm = signal('');
  readonly searchResults = signal<Skill[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor(
    private skillService: SkillService,
    private router: Router,
    public auth: AuthService,
    public state: CampusStateService,
  ) {}

  // Combine la source (toutes les compétences ou résultats ?q=) avec les filtres locaux
  get filteredSkills(): Skill[] {
    const results = this.searchResults();
    const base = this.activeSearchTerm() && results !== null ? results : this.state.skills();

    return base.filter((skill) => {
      const matchCat = this.selectedCategory === 'ALL' || skill.category === this.selectedCategory;
      const matchLevel = this.selectedLevel === 'ALL' || skill.level === this.selectedLevel;
      return matchCat && matchLevel;
    });
  }

  ngOnInit(): void {
    this.loadSkills();
    this.listenToSearch();
  }

  loadSkills(): void {
    this.loading.set(true);
    this.error.set(null);
    this.skillService.getSkills().subscribe({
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
        switchMap((term) => {
          const cleanTerm = (term ?? '').trim();
          this.activeSearchTerm.set(cleanTerm);
          this.error.set(null);
          if (!cleanTerm) {
            this.searchResults.set(null);
            return this.skillService.getSkills().pipe(catchError(() => of([])));
          }
          this.loading.set(true);
          return this.skillService.searchSkills(cleanTerm).pipe(catchError(() => of([])));
        }),
      )
      .subscribe((skills) => {
        if (this.activeSearchTerm()) {
          this.searchResults.set(skills);
        } else {
          this.state.setSkills(skills);
        }
        this.loading.set(false);
      });
  }

  resetFilters(): void {
    this.searchControl.setValue('');
    this.activeSearchTerm.set('');
    this.searchResults.set(null);
    this.selectedCategory = 'ALL';
    this.selectedLevel = 'ALL';
  }

  onViewDetails(skillId: number): void {
    this.router.navigate(['/skills', skillId]);
  }

  askDelete(skill: Skill): void {
    this.skillToDelete = skill;
  }

  cancelDelete(): void {
    this.skillToDelete = null;
  }

  confirmDelete(): void {
    const target = this.skillToDelete;
    if (!target) {
      return;
    }
    this.skillToDelete = null;

    this.skillService.deleteSkill(target.id).subscribe({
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
