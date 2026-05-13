# Niyya — Coordination collective de prières

Plateforme web permettant à des communautés (familles, groupes d'amis, associations) de coordonner des objectifs collectifs de prières. Chaque membre réserve une part de l'objectif et déclare sa progression en temps réel.

## Stack

| Couche | Technologie |
|---|---|
| Backend | FastAPI · Python 3.11+ · SQLAlchemy 2.x async · Alembic |
| Auth | JWT (access + refresh) · bcrypt |
| Base de données | PostgreSQL (prod) · SQLite (dev) |
| Frontend | React 18 · Vite · TypeScript · Tailwind CSS v4 · shadcn/ui |
| État serveur | TanStack Query v5 |
| Formulaires | react-hook-form + zod |

## Prérequis

- Python 3.11+
- Node.js 18+
- Git

## Installation — Backend

```bash
git clone <url-du-repo>
cd salatu-app/backend

python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux

pip install -e ".[dev]"

cp .env.example .env
# Éditer .env : renseigner SECRET_KEY
```

## Installation — Frontend

```bash
cd salatu-app/frontend

npm install

cp .env.example .env
# VITE_API_URL=http://localhost:8000/api/v1  (déjà configuré)
```

## Lancement local

### Backend

```bash
cd backend

# Appliquer les migrations (crée salatu.db en SQLite)
alembic upgrade head

# Démarrer le serveur
uvicorn app.main:app --reload
```

Le backend écoute sur **http://localhost:8000**.  
Documentation Swagger : **http://localhost:8000/docs**

### Frontend

```bash
cd frontend
npm run dev
```

Le frontend écoute sur **http://localhost:5173**.

## Tests

```bash
# Backend
cd backend && pytest

# Frontend
cd frontend && npm test
```

## Endpoints backend (v1)

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
GET    /api/v1/auth/me

POST   /api/v1/communities
GET    /api/v1/communities
GET    /api/v1/communities/{id}
POST   /api/v1/communities/join
POST   /api/v1/communities/{id}/leave
DELETE /api/v1/communities/{id}
DELETE /api/v1/communities/{id}/members/{user_id}

POST   /api/v1/communities/{id}/sessions
GET    /api/v1/communities/{id}/sessions
GET    /api/v1/sessions/{id}
PATCH  /api/v1/sessions/{id}
POST   /api/v1/sessions/{id}/close
POST   /api/v1/sessions/{id}/reserve
PATCH  /api/v1/sessions/{id}/progress
```

## Routes frontend

```
/         Dashboard (protégée)
/login    Connexion
/register Inscription
```

## Variables d'environnement

### Backend (`backend/.env`)

| Variable | Défaut | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite+aiosqlite:///./salatu.db` | URL SQLAlchemy |
| `SECRET_KEY` | _(à définir)_ | Clé de signature JWT |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Durée de vie access token |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Durée de vie refresh token |

### Frontend (`frontend/.env`)

| Variable | Défaut | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000/api/v1` | URL de l'API |

## Structure du projet

```
salatu-app/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/   # Routes FastAPI
│   │   ├── core/               # Config, sécurité, dépendances
│   │   ├── db/                 # Session SQLAlchemy
│   │   ├── models/             # Modèles ORM
│   │   ├── schemas/            # Schémas Pydantic
│   │   └── main.py
│   ├── alembic/                # Migrations
│   ├── tests/
│   └── pyproject.toml
└── frontend/
    ├── src/
    │   ├── api/                # Client Axios + types
    │   ├── components/
    │   │   ├── ui/             # Composants shadcn/ui
    │   │   └── layout/         # Header, ProtectedRoute
    │   ├── hooks/              # useAuth, useApi
    │   ├── pages/              # LoginPage, RegisterPage, DashboardPage
    │   ├── lib/                # utils (cn, formatters)
    │   ├── test/               # Tests Vitest + RTL
    │   └── App.tsx
    └── vite.config.ts
```
