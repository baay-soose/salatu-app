import asyncio
import os
import sys
from logging.config import fileConfig
from pathlib import Path

from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from alembic import context

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.config import settings  # noqa: E402
from app.db.session import Base  # noqa: E402
import app.models  # noqa: E402, F401 — enregistre tous les modèles

config = context.config


def get_alembic_database_url() -> str:
    """Détermine l'URL de la base pour Alembic.
    
    - En local (dev) : utilise settings.DATABASE_URL depuis .env
    - En prod (Railway) : utilise os.getenv("DATABASE_URL") et adapte le format
    """
    railway_url = os.getenv("DATABASE_URL")
    if railway_url:
        if railway_url.startswith("postgres://"):
            railway_url = railway_url.replace("postgres://", "postgresql://", 1)
        
        if railway_url.startswith("postgresql://") and "+asyncpg" not in railway_url:
            railway_url = railway_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        
        return railway_url
    
    return settings.DATABASE_URL


def is_sqlite_url(url: str) -> bool:
    """Détecte si l'URL pointe vers SQLite (pour activer render_as_batch)."""
    return url.startswith("sqlite")


config.set_main_option("sqlalchemy.url", get_alembic_database_url())

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Migrations en mode offline (sans connexion réelle).
    
    render_as_batch=True uniquement pour SQLite.
    """
    url = config.get_main_option("sqlalchemy.url")
    use_batch = is_sqlite_url(url)
    
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        render_as_batch=use_batch,  # ← True pour SQLite, False pour Postgres
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    """Migrations en mode online.
    
    render_as_batch=True uniquement pour SQLite.
    PostgreSQL n'en a pas besoin et ça causerait des erreurs avec les FK.
    """
    is_sqlite = connection.dialect.name == "sqlite"
    
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        render_as_batch=is_sqlite,  # ← True pour SQLite, False pour Postgres
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


def run_migrations_online() -> None:
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()