<div align="center">

# CampusSkill

**Plateforme universitaire d'échange de compétences et de mentorat entre étudiants**

![Angular 22](https://img.shields.io/badge/Angular-22_Standalone-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![JSON Server](https://img.shields.io/badge/JSON_Server-0.17.4-222222?style=flat-square)
![Vitest](https://img.shields.io/badge/Vitest-10%2F10_Passing-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-4F46E5?style=flat-square)

</div>

---

**CampusSkill** est une application Web SPA développée en **Angular 22 Standalone (Zoneless)** permettant aux étudiants d'un campus de publier leurs compétences, de rechercher des mentors par catégorie et niveau, de réserver des séances avec contrôle de disponibilité, de gérer le cycle de validation des demandes et d'évaluer les séances terminées, avec contrôle d'accès par rôles (**Étudiant** / **Administrateur**).

---

## Aperçu de l'interface

| Connexion (RBAC) | Tableau de bord |
| :---: | :---: |
| ![Page de connexion CampusSkill](docs/screenshots/login.png) | ![Tableau de bord CampusSkill](docs/screenshots/dashboard.png) |

| Catalogue des compétences (vue Étudiant) | Gestion des demandes (vue Administrateur) |
| :---: | :---: |
| ![Catalogue CampusSkill](docs/screenshots/skills.png) | ![Gestion des demandes CampusSkill](docs/screenshots/requests.png) |

---

## Fonctionnalités et contrôle d'accès (RBAC)

L'application applique la **défense en profondeur** sur trois niveaux : masquage conditionnel dans l'UI, protection des routes via Guards fonctionnels (`authGuard`, `roleGuard`) et vérification stricte dans les services HTTP.

| Fonctionnalité / Route | Étudiant | Administrateur | Contrôle appliqué |
| :--- | :---: | :---: | :--- |
| Connexion (`/login`) | Oui | Oui | Formulaire réactif + JSON Server |
| Tableau de bord (`/dashboard`) | Vue personnelle | Vue globale | `authGuard` + Signals |
| Catalogue & fiche (`/skills`, `/skills/:id`) | Lecture + recherche | Lecture + recherche | `authGuard` + RxJS `debounceTime` |
| Proposer une compétence (`/skills/new`) | Oui | Oui | `authGuard` + `roleGuard` |
| Modifier / Supprimer une compétence (`/skills/edit/:id`) | **Propriétaire uniquement (`userId`)** | **Toutes** | `canManageSkill()` + `SkillService` |
| Demander une séance (fiche compétence) | Oui | Oui | Contrôle créneau `checkAvailability()` |
| Suivre ses demandes (`/my-requests`) | **Ses demandes (`userId`)** | Redirigé (`403`) | `roleGuard(['student'])` + `getMyRequests()` |
| Accepter / Refuser / Clôturer (`/admin/requests`) | Non (`403`) | **Oui** | `roleGuard(['admin'])` + `SessionRequestService` |
| Publier un avis (séance `Terminée`) | Oui | Oui | `ReviewService` (`switchMap` sur `Terminée`) |
| Modérer / Supprimer les avis (`/admin/reviews`) | Non (`403`) | **Oui** | `roleGuard(['admin'])` + `ReviewService` |

---

## Stack technique et concepts Angular utilisés

- **Angular 22 Standalone & Zoneless** : `bootstrapApplication()` dans [main.ts](src/main.ts), providers fonctionnels (`provideRouter`, `provideHttpClient`, locale `fr-FR`) dans [app.config.ts](src/app/app.config.ts), zéro `NgModule`.
- **Angular Signals** : état partagé centralisé dans [CampusStateService](src/app/services/campus-state.service.ts) et [AuthService](src/app/services/auth.service.ts) (`signal()`, `computed()`, `set()`, `update()`).
- **RxJS** : recherche temps réel (`valueChanges`, `debounceTime(300)`, `distinctUntilChanged()`, `switchMap()`), chargements parallèles (`forkJoin()`) et gestion d'erreurs centralisée (`catchError()`).
- **Formulaires & Validations** :
  - **Reactive Forms** (`FormGroup`, `FormControl`, `Validators`) + validateurs personnalisés (`noBlankTextValidator`, `multipleOfFifteenValidator`, `futureOrTodayDateValidator`).
  - **Template-Driven Forms** (`FormsModule`, `[(ngModel)]`) dans le composant imbriqué [ReviewSectionComponent](src/app/pages/review-section/review-section.component.ts).
- **Control Flow moderne** : `@if` / `@else`, `@for (...; track ...)` et `@switch`.
- **Pipes & Directive** : [RatingStarsPipe](src/app/pipes/rating-stars.pipe.ts) (`★★★★☆ (4/5)`), [TruncatePipe](src/app/pipes/truncate.pipe.ts), pipes natifs (`DatePipe`, `UpperCasePipe`, `TitleCasePipe`, `DecimalPipe`) et directive [StatusBadgeDirective](src/app/directives/status-badge.directive.ts) (`[appStatusBadge]`).
- **Design** : Tailwind CSS v4 (Indigo `#4F46E5`, Émeraude `#10B981`, Slate `#F8FAFC`), typographie `Geist` avec `tabular-nums`, responsive desktop/tablette/mobile.

---

## Architecture du projet

```text
projet_front/
├── db.json                              # Données JSON Server (users, skills, sessionRequests, reviews)
├── docs/screenshots/                    # Captures d'écran utilisées dans ce README
├── report/
│   ├── guide_technique_campusskill.pdf  # Guide technique complet & justifications (LaTeX)
│   └── presentation_campusskill.pdf     # Diaporama de soutenance Beamer 16:9 (LaTeX)
└── src/app/
    ├── app.component.ts / .html         # Layout principal, toast global, RouterOutlet
    ├── app.config.ts                    # Configuration Standalone + HttpClient + locale fr-FR
    ├── app.routes.ts                    # Routes protégées par authGuard & roleGuard
    ├── guards/                          # auth.guard.ts, role.guard.ts
    ├── models/                          # user.model.ts, skill.model.ts, session-request.model.ts, review.model.ts
    ├── services/                        # auth.service.ts, skill.service.ts, session-request.service.ts, review.service.ts, campus-state.service.ts
    ├── pipes/                           # rating-stars.pipe.ts, truncate.pipe.ts
    ├── directives/                      # status-badge.directive.ts
    ├── shared/components/               # navbar/, skill-card/, status-badge/, confirm-dialog/
    └── pages/                           # login/, dashboard/, skill-list/, skill-detail/, skill-form/, my-requests/, requests-manager/, admin-reviews/, review-section/, unauthorized/, not-found/
```

---

## Démarrage rapide

### Prérequis
- **Node.js** `>= 22.22.3` (testé avec `v22.23.2`) et **npm**

### Installation et lancement (2 terminaux)

```bash
# 1. Cloner le dépôt et installer les dépendances
git clone https://github.com/omarsafi3/campusSkill.git
cd campusSkill
npm install
```

```bash
# 2. Terminal 1 — Démarrer l'API REST JSON Server (port 3000)
npm run api
```

```bash
# 3. Terminal 2 — Démarrer l'application Angular (port 4200)
npm start
```

Ouvrir ensuite **`http://localhost:4200`** dans le navigateur.

### Comptes de test (`db.json`)

| Rôle | Nom | Email | Mot de passe |
| :--- | :--- | :--- | :--- |
| **Étudiant** | Ahmed Ben Ali | `student@campus.tn` | `123456` |
| **Administrateur** | Administrateur | `admin@campus.tn` | `123456` |

---

## Tests et compilation

```bash
# Compilation de production
npm run build

# Exécution des tests unitaires (Vitest — 10 tests : Pipes, Signals, Validateurs, Guards & RBAC)
npm test -- --watch=false
```

---

## Documentation et supports de soutenance

- [Guide technique & justifications des choix (PDF)](report/guide_technique_campusskill.pdf) — comparatifs architecturaux, explication couche par couche et questions/réponses de soutenance.
- [Présentation Beamer 16:9 (PDF)](report/presentation_campusskill.pdf) — 13 diapositives prêtes pour la soutenance.

---

> **Note pédagogique :** l'authentification par JSON Server (mots de passe en clair dans `db.json` et session `localStorage`) est destinée exclusivement à une démonstration universitaire front-end et ne convient pas à un déploiement en production sans backend sécurisé (JWT, hachage `bcrypt`/`Argon2` et contrôle d'accès côté serveur).
