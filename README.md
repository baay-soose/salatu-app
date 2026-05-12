# Salatu — Coordination collective de prières

Plateforme web permettant à des communautés (familles, groupes d'amis, associations) de coordonner des objectifs collectifs de prières. Chaque membre réserve une part de l'objectif et déclare sa progression en temps réel.

## Stack

| Couche | Technologie |
|---|---|
| Backend | FastAPI · Python 3.11+ · SQLAlchemy 2.x async · Alembic |
| Auth | JWT (access + refresh) · bcrypt |
| Base de données | PostgreSQL (prod) · SQLite (dev) |
| Frontend _(à venir)_ | React 18 · Vite · TypeScript · Tailwind CSS |

## Prérequis

- Python 3.11+
- Git

## Installation

```bash
# Cloner le dépôt
git clone <url-du-repo>
cd salatu-app/backend

# Créer l'environnement virtuel
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux

# Installer les dépendances
pip install -e ".[dev]"

# Configurer l'environnement
cp .env.example .env
# Éditer .env : renseigner SECRET_KEY (et DATABASE_URL pour PostgreSQL)
```

## Lancement local

```bash
cd backend

# Appliquer les migrations (crée salatu.db en SQLite)
alembic upgrade head

# Démarrer le serveur de développement
uvicorn app.main:app --reload
```

Le serveur écoute sur **http://localhost:8000**.

Documentation interactive Swagger : **http://localhost:8000/docs**

## Endpoints disponibles (v1)

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
GET    /api/v1/auth/me

POST   /api/v1/communities
GET    /api/v1/communities
GET    /api/v1/communities/{id}
POST   /api/v1/communities/join
DELETE /api/v1/communities/{id}/members/{user_id}
```

## Tests

```bash
cd backend
pytest
```

## Variables d'environnement

| Variable | Défaut | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite+aiosqlite:///./salatu.db` | URL de connexion SQLAlchemy |
| `SECRET_KEY` | _(à définir)_ | Clé de signature JWT |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Durée de vie de l'access token |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Durée de vie du refresh token |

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
└── frontend/                   # À venir
```
