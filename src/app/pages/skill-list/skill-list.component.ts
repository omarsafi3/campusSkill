import { Component, OnInit, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, of, switchMap } from 'rxjs';
import { SKILL_CATEGORIES, SKILL_LEVELS, Skill } from '../../models/skill.model';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';
import { SkillService } from '../../services/skill.service';
import { SkillCardComponent } from '../../shared/components/skill-card/skill-card.component';

// Page catalogue des compétences avec recherche RxJS et filtres [(ngModel)]
@Component({
  selector: 'app-skill-list',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, SkillCardComponent],
  templateUrl: './skill-list.component.html',
})
export class SkillListComponent implements OnInit {
  readonly categories = SKILL_CATEGORIES;
  readonly levels = SKILL_LEVELS;

  readonly searchControl = new FormControl('');
  selectedCategory = 'ALL';
  selectedLevel = 'ALL';

  readonly activeSearchTerm = signal('');
  readonly searchResults = signal<Skill[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(
    private skillService: SkillService,
    private router: Router,
    public auth: AuthService,
    public state: CampusStateService,
  ) {}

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
    this.error.set('');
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
          this.error.set('');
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

  deleteSkill(skill: Skill): void {
    if (!window.confirm(`Supprimer définitivement la compétence « ${skill.title} » ?`)) {
      return;
    }

    this.skillService.deleteSkill(skill.id).subscribe({
      next: () => {
        this.state.removeSkill(skill.id);
        if (this.searchResults() !== null) {
          this.searchResults.update((list) =>
            list ? list.filter((s) => s.id !== skill.id) : null,
          );
        }
        this.state.notify(`Compétence « ${skill.title} » supprimée.`);
      },
      error: (err: Error) => {
        this.state.notify(err.message, 'error');
      },
    });
  }
}
