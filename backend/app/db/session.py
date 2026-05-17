from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from app.core.config import settings


def get_database_url() -> str:
    """Adapte l'URL DATABASE_URL pour SQLAlchemy async.
    Railway fournit postgresql://, mais on a besoin de postgresql+asyncpg://
    SQLite local marche déjà avec sqlite+aiosqlite:// (pas de transformation).
    """
    url = settings.DATABASE_URL
    
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif url.startswith("postgres://"):  # Heroku-style legacy
        url = url.replace("postgres://", "postgresql+asyncpg://", 1)
    
    return url


engine = create_async_engine(get_database_url(), echo=False)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)