import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';
import { SessionRequestService } from '../../services/session-request.service';
import { SkillService } from '../../services/skill.service';

// Page de connexion avec formulaire réactif validé et chargement initial selon le rôle
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly skillService = inject(SkillService);
  private readonly requestService = inject(SessionRequestService);
  private readonly state = inject(CampusStateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6)],
    }),
  });

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  fillDemoAccount(email: string, password: string): void {
    this.errorMessage.set(null);
    this.loginForm.setValue({ email, password });
    this.loginForm.markAllAsTouched();
  }

  onSubmit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const { email, password } = this.loginForm.getRawValue();

    this.auth
      .login(email, password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (user) => {
          const requests$ =
            user.role === 'admin'
              ? this.requestService.getRequests()
              : this.requestService.getMyRequests();

          forkJoin({
            skills: this.skillService.getSkills(),
            requests: requests$,
          })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: ({ skills, requests }) => {
                this.state.setSkills(skills);
                this.state.setRequests(requests);
                this.finishLogin(user.name);
              },
              error: () => {
                this.finishLogin(user.name);
              },
            });
        },
        error: (err: Error) => {
          this.submitting.set(false);
          this.errorMessage.set(err.message);
        },
      });
  }

  private finishLogin(name: string): void {
    this.submitting.set(false);
    this.state.notify(`Bienvenue, ${name}.`);
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const safeTarget =
      returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('/login')
        ? returnUrl
        : '/dashboard';
    this.router.navigateByUrl(safeTarget);
  }
}
