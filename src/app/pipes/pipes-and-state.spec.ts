import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { RatingStarsPipe } from './rating-stars.pipe';
import { TruncatePipe } from './truncate.pipe';
import { CampusStateService } from '../services/campus-state.service';
import { multipleOfFifteenValidator } from '../pages/skill-form/skill-form.component';

describe('CampusSkill — Pipes, Signals et Validateurs', () => {
  it('RatingStarsPipe formate les notes correctement', () => {
    const pipe = new RatingStarsPipe();
    expect(pipe.transform(0)).toBe('Aucun avis');
    expect(pipe.transform(4)).toBe('★★★★☆ (4/5)');
    expect(pipe.transform(4.5)).toBe('★★★★★ (4.5/5)');
  });

  it('TruncatePipe tronque uniquement au-delà de la limite', () => {
    const pipe = new TruncatePipe();
    expect(pipe.transform('Court', 20)).toBe('Court');
    expect(pipe.transform('Description très longue pour un test', 15)).toBe('Description trè...');
  });

  it('CampusStateService recalcule ses compteurs via computed()', () => {
    const state = new CampusStateService();
    state.setSkills([
      {
        id: 1,
        userId: 1,
        title: 'Angular',
        category: 'Programmation',
        level: 'Intermédiaire',
        mentorName: 'Youssef',
        mentorEmail: 'y@campus.univ.fr',
        description: 'Description détaillée Angular.',
        durationMinutes: 60,
        rating: 4,
        createdAt: '2026-11-01',
        available: true,
      },
      {
        id: 2,
        userId: 3,
        title: 'Maths',
        category: 'Mathématiques',
        level: 'Avancé',
        mentorName: 'Salma',
        mentorEmail: 's@campus.univ.fr',
        description: 'Description détaillée Maths.',
        durationMinutes: 45,
        rating: 0,
        createdAt: '2026-11-02',
        available: false,
      },
    ]);

    state.setRequests([
      {
        id: 1,
        userId: 1,
        skillId: 1,
        skillTitle: 'Angular',
        studentName: 'Mehdi',
        studentEmail: 'm@campus.univ.fr',
        preferredDate: '2026-12-01',
        message: 'Révision RxJS et Signals.',
        status: 'En attente',
        createdAt: '2026-11-10',
      },
      {
        id: 2,
        userId: 3,
        skillId: 1,
        skillTitle: 'Angular',
        studentName: 'Clara',
        studentEmail: 'c@campus.univ.fr',
        preferredDate: '2026-12-02',
        message: 'Révision formulaires réactifs.',
        status: 'Validée',
        createdAt: '2026-11-11',
      },
    ]);

    expect(state.totalSkillsCount()).toBe(2);
    expect(state.availableSkillsCount()).toBe(1);
    expect(state.pendingRequestsCount()).toBe(1);
    expect(state.validatedRequestsCount()).toBe(1);
  });

  it('multipleOfFifteenValidator valide les multiples de 15', () => {
    expect(multipleOfFifteenValidator(new FormControl(45))).toBeNull();
    expect(multipleOfFifteenValidator(new FormControl(50))).toEqual({
      notMultipleOfFifteen: true,
    });
  });
});
