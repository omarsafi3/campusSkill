import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app.component';
import { AuthService } from './services/auth.service';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows navbar only when authenticated', async () => {
    const auth = TestBed.inject(AuthService);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('header')).toBeNull();

    auth.currentUser.set({
      id: 1,
      name: 'Ahmed Ben Ali',
      email: 'student@campus.tn',
      role: 'student',
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('header')?.textContent).toContain(
      'CampusSkill',
    );
  });
});
