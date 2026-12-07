import { Component, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CampusStateService } from '../../services/campus-state.service';

// Page de connexion avec formulaire réactif et boutons de connexion rapide en 1 clic
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  constructor(
    private auth: AuthService,
    private state: CampusStateService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  // Connexion en 1 clic pour les comptes étudiants de démonstration
  loginWithDemoAccount(email: string, password: string): void {
    this.errorMessage.set(null);
    this.loginForm.setValue({ email, password });
    this.loginForm.markAllAsTouched();
    this.onSubmit();
  }

  onSubmit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const email = this.loginForm.value.email ?? '';
    const password = this.loginForm.value.password ?? '';

    this.auth.login(email, password).subscribe({
      next: (user) => {
        this.submitting.set(false);
        this.state.notify(`Bienvenue, ${user.name}.`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const safeTarget =
          returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('/login')
            ? returnUrl
            : '/dashboard';
        this.router.navigateByUrl(safeTarget);
      },
      error: (err: Error) => {
        this.submitting.set(false);
        this.errorMessage.set(err.message);
      },
    });
  }
}
