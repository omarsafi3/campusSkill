<div align="center">

# CampusSkill

**Plateforme universitaire pair-à-pair d'échange de compétences et de mentorat entre étudiants**

![Angular 22](https://img.shields.io/badge/Angular-22_Standalone-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![JSON Server](https://img.shields.io/badge/JSON_Server-0.17.4-222222?style=flat-square)
![Vitest](https://img.shields.io/badge/Vitest-10%2F10_Passing-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-4F46E5?style=flat-square)

</div>

---

**CampusSkill** est une application Web SPA développée en **Angular 22 Standalone (Zoneless)** reposant sur un fonctionnement **pair-à-pair entre étudiants** : chaque étudiant peut publier ses compétences en tant que mentor, rechercher des mentors par catégorie et niveau, réserver des séances avec contrôle de disponibilité, traiter les demandes reçues sur ses propres compétences (**Valider**, **Refuser**, **Terminer**), suivre ses demandes envoyées et évaluer les séances terminées.

---

## Aperçu de l'interface

| Connexion étudiant | Tableau de bord |
| :---: | :---: |
| ![Page de connexion CampusSkill](docs/screenshots/login.png) | ![Tableau de bord CampusSkill](docs/screenshots/dashboard.png) |

| Catalogue des compétences | Demandes reçues (espace mentor) |
| :---: | :---: |
| ![Catalogue CampusSkill](docs/screenshots/skills.png) | ![Demandes reçues CampusSkill](docs/screenshots/requests.png) |

---

## Fonctionnalités et contrôle d'accès (Pair-à-Pair)

Toutes les routes applicatives sont protégées par le guard fonctionnel `authGuard` ([auth.guard.ts](src/app/guards/auth.guard.ts)), complété par des contrôles de propriété dans l'interface et les services HTTP :

| Fonctionnalité / Route | Règle d'accès | Contrôle appliqué |
| :--- | :--- | :--- |
| Connexion (`/login`) | Publique | Formulaire réactif + JSON Server |
| Tableau de bord (`/dashboard`) | Tout étudiant connecté | `authGuard` + Signals (`skills`, `sentRequests`, `receivedRequests`) |
| Catalogue & fiche (`/skills`, `/skills/:id`) | Tout étudiant connecté | `authGuard` + recherche RxJS (`debounceTime`) + filtres `[(ngModel)]` |
| Proposer une compétence (`/skills/new`) | Tout étudiant connecté | `authGuard` + Reactive Form + validateurs personnalisés |
| Modifier / Supprimer (`/skills/edit/:id`) | **Propriétaire uniquement (`skill.userId === user.id`)** | `canManageSkill()` dans [AuthService](src/app/services/auth.service.ts) + redirection `/skills` |
| Demander une séance (`/skills/:id`) | Étudiants **autres que le mentor propriétaire** | Masqué si `isOwner`, contrôle créneau `checkAvailability()` + `switchMap` |
| Mes demandes envoyées (`/my-requests`) | **Demandes créées par l'étudiant (`userId`)** | `authGuard` + `getMyRequests()` |
| Demandes reçues (`/received-requests`) | **Demandes adressées au mentor (`mentorId`)** | `authGuard` + `getReceivedRequests()` (**Valider**, **Refuser**, **Terminer**, **Supprimer**) |
| Publier un avis (`/skills/:id`) | Étudiant ayant une séance **`Terminée`** (hors mentor propriétaire) | `!isOwner && hasCompletedSession` + `ReviewService.addReview()` (`switchMap`) |

---

## Stack technique et concepts Angular utilisés

- **Angular 22 Standalone & Zoneless** : `bootstrapApplication()` dans [main.ts](src/main.ts), providers fonctionnels (`provideRouter`, `provideHttpClient`, locale `fr-FR`) dans [app.config.ts](src/app/app.config.ts), zéro `NgModule`.
- **Injection de dépendances classique** : `constructor(...)` dans tous les composants et services (`@Injectable({ providedIn: 'root' })`) ; `inject()` est utilisé uniquement dans le guard fonctionnel [authGuard](src/app/guards/auth.guard.ts).
- **Angular Signals** : état partagé centralisé dans [CampusStateService](src/app/services/campus-state.service.ts) et [AuthService](src/app/services/auth.service.ts) avec `signal()`, `computed()`, `set()`, `update()` et `effect()`, plus Signals locaux dans les composants pour les retours HTTP asynchrones (mode Zoneless).
- **RxJS simple** :
  - Recherche temps réel dans [SkillListComponent](src/app/pages/skill-list/skill-list.component.ts) (`valueChanges`, `debounceTime(300)`, `switchMap()`, `catchError(() => of([]))`).
  - Chaînage `checkAvailability()` $\rightarrow$ `addRequest()` via `switchMap()` dans [SkillDetailComponent](src/app/pages/skill-detail/skill-detail.component.ts).
  - Opérateurs `pipe()`, `tap()`, `map()`, `switchMap()` et `catchError()` dans les services HTTP.
- **Formulaires & Validations** :
  - **Reactive Forms** (`FormGroup`, `FormControl`, `Validators`) + validateurs personnalisés (`noBlankTextValidator`, `multipleOfFifteenValidator`, `futureOrTodayDateValidator`).
  - **Template-Driven Forms** (`FormsModule`, `[(ngModel)]`) dans [ReviewSectionComponent](src/app/shared/components/review-section/review-section.component.ts) et les filtres de [SkillListComponent](src/app/pages/skill-list/skill-list.component.ts).
- **Composants imbriqués** : `@Input()` et `@Output() ... = new EventEmitter()` dans [SkillCardComponent](src/app/shared/components/skill-card/skill-card.component.ts), [ReviewSectionComponent](src/app/shared/components/review-section/review-section.component.ts) et [ConfirmDialogComponent](src/app/shared/components/confirm-dialog/confirm-dialog.component.ts).
- **Control Flow moderne** : `@if` / `@else` et `@for (...; track ...)`.
- **Pipes & Directive** : [RatingStarsPipe](src/app/pipes/rating-stars.pipe.ts) (`★★★★☆ (4/5)`), [TruncatePipe](src/app/pipes/truncate.pipe.ts), pipes natifs (`DatePipe`, `UpperCasePipe`, `TitleCasePipe`, `DecimalPipe`) et directive [StatusBadgeDirective](src/app/directives/status-badge.directive.ts) (`[appStatusBadge]`) appliquée directement dans les templates.
- **Design** : Tailwind CSS v4 (Indigo `#4F46E5`, Émeraude `#10B981`, Slate `#F8FAFC`), typographie `Geist` avec `tabular-nums`, responsive desktop/tablette/mobile.

---

## Architecture du projet

```text
campusSkill/
├── db.json                              # Données JSON Server (users, skills, sessionRequests, reviews)
├── docs/screenshots/                    # Captures d'écran utilisées dans ce README
├── report/
│   ├── guide_technique_campusskill.tex  # Source LaTeX du guide technique complet
│   ├── guide_technique_campusskill.pdf  # Guide technique compilé
│   ├── presentation_campusskill.tex     # Source LaTeX du diaporama Beamer 16:9
│   └── presentation_campusskill.pdf     # Diaporama de soutenance compilé
└── src/app/
    ├── app.component.ts / .html         # Layout principal, toast global, RouterOutlet
    ├── app.config.ts                    # Configuration Standalone + HttpClient + locale fr-FR
    ├── app.routes.ts                    # Routes protégées par authGuard
    ├── guards/                          # auth.guard.ts
    ├── models/                          # user.model.ts, skill.model.ts, session-request.model.ts, review.model.ts
    ├── services/                        # auth.service.ts, skill.service.ts, session-request.service.ts, review.service.ts, campus-state.service.ts
    ├── pipes/                           # rating-stars.pipe.ts, truncate.pipe.ts
    ├── directives/                      # status-badge.directive.ts
    ├── shared/components/               # navbar/, skill-card/, review-section/, confirm-dialog/
    └── pages/                           # login/, dashboard/, skill-list/, skill-detail/, skill-form/, my-requests/, requests-manager/, not-found/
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

### Comptes étudiants de démonstration (`db.json`)

| Étudiant | Nom | Email | Mot de passe | Compétences proposées |
| :--- | :--- | :--- | :--- | :--- |
| **Étudiant 1** | Ahmed Ben Ali | `ahmed@campus.tn` | `123456` | Angular & TypeScript Moderne, Algorithmique & Python |
| **Étudiant 2** | Inès Mansouri | `ines@campus.tn` | `123456` | Prototypage UI/UX sur Figma, Anglais technique & TOEIC, Algèbre linéaire |
| **Étudiant 3** | Mehdi Trabelsi | `mehdi@campus.tn` | `123456` | Java Orienté Objet, Excel avancé, Allemand Erasmus |

---

## Tests et compilation

```bash
# Compilation de production
npm run build

# Exécution des tests unitaires (Vitest — 10 tests : Pipes, Signals, Validateurs, authGuard & règles pair-à-pair)
npm test -- --watch=false
```

---

## Documentation et supports de soutenance

- [Guide technique & justifications des choix (LaTeX)](report/guide_technique_campusskill.tex) · [PDF](report/guide_technique_campusskill.pdf) — comparatifs architecturaux, explication couche par couche et questions/réponses de soutenance.
- [Présentation Beamer 16:9 (LaTeX)](report/presentation_campusskill.tex) · [PDF](report/presentation_campusskill.pdf) — 13 diapositives prêtes pour la soutenance.

---

> **Note pédagogique :** l'authentification par JSON Server (mots de passe en clair dans `db.json` et session `localStorage`) est destinée exclusivement à une démonstration universitaire front-end et ne convient pas à un déploiement en production sans backend sécurisé (JWT, hachage `bcrypt`/`Argon2` et contrôle d'accès côté serveur).
