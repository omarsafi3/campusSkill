import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Page 404 affichée pour toute route inconnue
@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section
      class="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white px-6 py-12 text-center"
    >
      <p class="num text-sm font-semibold text-[#4F46E5]">Erreur 404</p>
      <h1 class="mt-2 text-2xl font-semibold text-slate-900">Page introuvable</h1>
      <p class="mt-2 text-sm text-slate-600">
        L'adresse demandée n'existe pas ou a été déplacée dans CampusSkill.
      </p>
      <a
        routerLink="/dashboard"
        class="mt-6 inline-flex rounded-md bg-[#4F46E5] px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
      >
        Retour au tableau de bord
      </a>
    </section>
  `,
})
export class NotFoundComponent {}
