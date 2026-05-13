# Application de gestion collective de prières — Spécifications MVP

## Concept

Plateforme web permettant à des communautés (familles, groupes d'amis, associations religieuses) de coordonner des objectifs collectifs de prières (ex: 15 000 *salatu alan-nabi* tous les jeudis). Chaque membre réserve une part de l'objectif total et déclare sa progression. La plateforme est ouverte à toute communauté qui souhaite l'utiliser.

Stratégie : **Web d'abord**, application mobile dans une phase ultérieure (l'API doit donc être pensée pour être consommée par un client mobile plus tard).

## Stack technique

- **Backend** : FastAPI (Python 3.11+), SQLAlchemy 2.x, Pydantic v2, Alembic pour les migrations
- **Base de données** : PostgreSQL (SQLite acceptable pour le développement local initial)
- **Authentification** : JWT (access + refresh tokens), bcrypt pour le hashage des mots de passe
- **Frontend** : React 18 + Vite + TypeScript, Tailwind CSS, React Query (TanStack Query) pour la gestion de l'état serveur
- **Temps réel** : polling au début (toutes les 3-5 secondes sur la page d'une session active), WebSockets plus tard si nécessaire
- **Tests** : pytest pour le backend, Vitest pour le frontend
- **Hébergement cible** : Railway ou Render (backend + DB), Vercel ou Netlify (frontend)

## Entités principales

### User
- `id` (UUID)
- `email` (unique, indexé)
- `nom_complet`
- `mot_de_passe_hash`
- `created_at`, `updated_at`

### Community
- `id` (UUID)
- `nom`
- `description` (optionnel)
- `admin_id` (FK → User)
- `code_invitation` (court, unique, ex: 8 caractères)
- `created_at`

### CommunityMember
- `user_id` (FK → User)
- `community_id` (FK → Community)
- `role` (enum: `admin`, `membre`)
- `joined_at`
- Clé primaire composite (`user_id`, `community_id`)

### PrayerSession
- `id` (UUID)
- `community_id` (FK → Community)
- `titre` (ex: "Salatu alan-nabi du jeudi 14 mai")
- `type_priere` (texte libre, ex: "Salatu alan-nabi", "Istighfar", "Sourate Al-Ikhlas")
- `objectif_total` (entier > 0)
- `deadline` (datetime, optionnel)
- `status` (enum: `active`, `complete`, `archivee`)
- `created_by` (FK → User)
- `created_at`

### Contribution
- `id` (UUID)
- `session_id` (FK → PrayerSession)
- `user_id` (FK → User)
- `montant_reserve` (entier ≥ 0)
- `montant_complete` (entier ≥ 0, ≤ montant_reserve)
- `updated_at`
- Contrainte unique (`session_id`, `user_id`) — un seul enregistrement par membre par session

## Endpoints API (v1)

### Authentification
- `POST /auth/register` — inscription
- `POST /auth/login` — connexion (retourne access + refresh tokens)
- `POST /auth/refresh` — rafraîchir l'access token
- `GET /auth/me` — infos de l'utilisateur courant

### Communautés
- `POST /communities` — créer une communauté (le créateur devient admin)
- `GET /communities` — lister les communautés de l'utilisateur courant
- `GET /communities/{id}` — détails d'une communauté
- `POST /communities/join` — rejoindre via `code_invitation`
- `DELETE /communities/{id}/members/{user_id}` — retirer un membre (admin uniquement)

### Sessions de prière
- `POST /communities/{id}/sessions` — créer une session (admin uniquement)
- `GET /communities/{id}/sessions` — lister les sessions d'une communauté
- `GET /sessions/{id}` — détails d'une session avec toutes les contributions
- `PATCH /sessions/{id}` — modifier (admin uniquement)
- `POST /sessions/{id}/close` — clôturer une session (admin)

### Contributions
- `POST /sessions/{id}/reserve` — réserver un montant (`{ "montant": 1000 }`)
  - Validation serveur : la somme totale des réservations ne doit pas dépasser `objectif_total`
- `PATCH /sessions/{id}/progress` — déclarer une progression (`{ "montant_complete": 750 }`)
  - Validation : `montant_complete ≤ montant_reserve`

## Règles métier importantes

1. **Pas de sur-réservation** : la somme des `montant_reserve` de toutes les contributions d'une session ne peut jamais dépasser `objectif_total`. À gérer côté backend avec une transaction et un verrou.
2. **Progression bornée** : un membre ne peut pas déclarer plus que ce qu'il a réservé.
3. **Une contribution par membre par session** : si un membre veut augmenter sa réservation, on met à jour la même ligne.
4. **Statut auto-complet** : quand la somme des `montant_complete` atteint `objectif_total`, la session passe en `complete` (peut rester manuel au début).

## Écrans frontend (MVP)

1. **Page de connexion / inscription**
2. **Tableau de bord** : liste des communautés de l'utilisateur, bouton "Créer une communauté" et "Rejoindre via code"
3. **Page communauté** : liste des sessions actives, archivées, et bouton "Créer une session" si admin
4. **Page session** : barre de progression collective, liste des contributions des membres, deux actions : "Réserver un montant" et "Déclarer ma progression"
5. **Profil utilisateur** : modifier nom, mot de passe

## Hors MVP (à garder pour plus tard)

- Notifications push / email (rappels avant la deadline)
- Statistiques et historique de participation
- Système de badges / gamification
- Application mobile native
- Multi-langues (français, wolof, arabe, anglais)
- Sessions récurrentes automatiques (ex: "tous les jeudis")
- Templates de prières pré-définis

## Structure de dossiers proposée

```
salatu-app/
├── backend/
│   ├── app/
│   │   ├── api/           # routes FastAPI
│   │   ├── core/          # config, sécurité, dépendances
│   │   ├── db/            # session SQLAlchemy, init
│   │   ├── models/        # modèles SQLAlchemy
│   │   ├── schemas/       # schémas Pydantic
│   │   ├── services/      # logique métier
│   │   └── main.py
│   ├── alembic/
│   ├── tests/
│   ├── pyproject.toml
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── api/           # client HTTP
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## Plan d'attaque suggéré (ordre des sessions Claude Code)

1. **Session 1** : Initialiser le backend FastAPI, configurer SQLAlchemy + Alembic, créer les modèles `User` et `Community`, implémenter l'authentification JWT
2. **Session 2** : Compléter les endpoints des communautés (création, rejoindre, lister)
3. **Session 3** : Modèles `PrayerSession` + `Contribution`, endpoints associés avec validation des règles métier (verrous transactionnels)
4. **Session 4** : Initialiser le frontend React + Vite + TypeScript, mettre en place le routing et l'authentification côté client
5. **Session 5** : Pages communautés et création de session
6. **Session 6** : Page session avec polling, réservation et déclaration de progression
7. **Session 7** : Polissage UI/UX, déploiement
