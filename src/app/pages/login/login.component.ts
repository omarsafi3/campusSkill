import { Component, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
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
  readonly errorMessage = signal('');

  readonly loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  constructor(
    private auth: AuthService,
    private state: CampusStateService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  loginWithDemoAccount(email: string, password: string): void {
    this.errorMessage.set('');
    this.loginForm.setValue({ email, password });
    this.onSubmit();
  }

  onSubmit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    const email = this.loginForm.value.email ?? '';
    const password = this.loginForm.value.password ?? '';

    this.auth.login(email, password).subscribe({
      next: (user) => {
        this.submitting.set(false);
        this.state.notify(`Bienvenue, ${user.name}.`);
        this.router.navigate(['/dashboard']);
      },
      error: (err: Error) => {
        this.submitting.set(false);
        this.errorMessage.set(err.message);
      },
    });
  }
}
