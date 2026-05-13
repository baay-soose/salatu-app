import uuid
from datetime import datetime

from pydantic import BaseModel, field_validator

from app.models.prayer_session import SessionStatus


class PrayerSessionCreate(BaseModel):
    title: str
    prayer_type: str
    target_count: int
    deadline: datetime | None = None

    @field_validator("target_count")
    @classmethod
    def objectif_positif(cls, v: int) -> int:
        if v <= 0:
            raise ValueError("L'objectif doit être supérieur à 0")
        return v


class PrayerSessionRead(BaseModel):
    id: uuid.UUID
    community_id: uuid.UUID
    title: str
    prayer_type: str
    target_count: int
    deadline: datetime | None
    status: SessionStatus
    created_by: uuid.UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}


class PrayerSessionUpdate(BaseModel):
    title: str | None = None
    prayer_type: str | None = None
    target_count: int | None = None
    deadline: datetime | None = None

    @field_validator("target_count")
    @classmethod
    def objectif_positif(cls, v: int | None) -> int | None:
        if v is not None and v <= 0:
            raise ValueError("L'objectif doit être supérieur à 0")
        return v


class ContributionSummary(BaseModel):
    user_id: uuid.UUID
    full_name: str
    reserved_count: int
    completed_count: int


class PrayerSessionDetail(PrayerSessionRead):
    total_reserved: int
    total_completed: int
    completion_percentage: float
    contributions: list[ContributionSummary]
