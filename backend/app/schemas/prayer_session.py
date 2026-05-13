import uuid
from datetime import datetime

from pydantic import BaseModel, field_validator

from app.models.prayer_session import SessionStatus


class PrayerSessionCreate(BaseModel):
    titre: str
    type_priere: str
    objectif_total: int
    deadline: datetime | None = None

    @field_validator("objectif_total")
    @classmethod
    def objectif_positif(cls, v: int) -> int:
        if v <= 0:
            raise ValueError("L'objectif doit être supérieur à 0")
        return v


class PrayerSessionRead(BaseModel):
    id: uuid.UUID
    community_id: uuid.UUID
    titre: str
    type_priere: str
    objectif_total: int
    deadline: datetime | None
    status: SessionStatus
    created_by: uuid.UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}


class PrayerSessionUpdate(BaseModel):
    titre: str | None = None
    type_priere: str | None = None
    objectif_total: int | None = None
    deadline: datetime | None = None

    @field_validator("objectif_total")
    @classmethod
    def objectif_positif(cls, v: int | None) -> int | None:
        if v is not None and v <= 0:
            raise ValueError("L'objectif doit être supérieur à 0")
        return v


class ContributionSummary(BaseModel):
    user_id: uuid.UUID
    nom_complet: str
    montant_reserve: int
    montant_complete: int


class PrayerSessionDetail(PrayerSessionRead):
    total_reserve: int
    total_complete: int
    pourcentage: float  # % de completion basé sur montant_complete / objectif_total
    contributions: list[ContributionSummary]
