import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

// Page 403 affichée lorsqu'un utilisateur tente d'accéder à une ressource non autorisée pour son rôle
@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section
      class="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white px-6 py-12 text-center"
    >
      <p class="num text-sm font-semibold text-rose-700">Accès refusé · Erreur 403</p>
      <h1 class="mt-2 text-2xl font-semibold text-slate-900">Autorisation insuffisante</h1>
      <p class="mt-2 text-sm leading-relaxed text-slate-600">
        Votre compte actuel
        <strong class="font-medium text-slate-900">
          ({{ auth.currentUser()?.name }} — {{ auth.isAdmin() ? 'Administrateur' : 'Étudiant' }})
        </strong>
        ne dispose pas des permissions requises pour consulter ou modifier cette ressource.
      </p>

      <div class="mt-6 flex flex-wrap justify-center gap-3">
        <a
          routerLink="/dashboard"
          class="rounded-md bg-[#4F46E5] px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Retour au tableau de bord
        </a>
        <a
          routerLink="/skills"
          class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Parcourir les compétences
        </a>
      </div>
    </section>
  `,
})
export class UnauthorizedComponent {
  readonly auth = inject(AuthService);
}
