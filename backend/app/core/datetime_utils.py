"""Utilitaires datetime pour gérer timezone-naive vs timezone-aware uniformément.

Convention Niyya :
- En DB : tous les datetimes sont timezone-naive en UTC (TIMESTAMP WITHOUT TIME ZONE)
- En code : utiliser utcnow_naive() pour sauver, utcnow_aware() pour comparer avec JWT iat
"""
from datetime import datetime, timezone


def utcnow_naive() -> datetime:
    """Heure UTC actuelle SANS timezone info.

    Compatible avec les colonnes DateTime SQLAlchemy (TIMESTAMP WITHOUT TIME ZONE en Postgres).
    Utiliser pour : expires_at, created_at, updated_at, verified_at, used_at, etc.
    """
    return datetime.now(timezone.utc).replace(tzinfo=None)


def utcnow_aware() -> datetime:
    """Heure UTC actuelle AVEC timezone info.

    Utiliser uniquement pour comparaisons avec datetimes externes timezone-aware
    (ex: JWT iat claim après conversion).
    """
    return datetime.now(timezone.utc)


def to_aware_utc(dt: datetime | None) -> datetime | None:
    """Convertit un datetime naive (depuis DB) en aware UTC pour comparaisons.

    Utile pour comparer password_changed_at (naive, DB) avec JWT iat (aware, token).
    """
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt
