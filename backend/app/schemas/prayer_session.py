from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Literal, Union

from pydantic import AliasChoices, BaseModel, Field, field_validator


from app.models.prayer_session import SessionStatus, SessionType
from app.schemas.contribution import ContributionRead


# ---------------------------------------------------------------------------
# Schémas de création — discriminés par session_type
# ---------------------------------------------------------------------------

class QuranSessionCreate(BaseModel):
    session_type: Literal[SessionType.QURAN]
    title: str = Field(min_length=3, max_length=100)
    khatm_repetitions: int = Field(ge=1, le=100)
    deadline: datetime | None = None


class DrussSessionCreate(BaseModel):
    session_type: Literal[SessionType.DRUSS]
    title: str = Field(min_length=3, max_length=100)
    content_name: str = Field(min_length=2, max_length=100)
    target_count: int = Field(ge=1)
    deadline: datetime | None = None


class WirdSessionCreate(BaseModel):
    session_type: Literal[SessionType.WIRD]
    title: str = Field(min_length=3, max_length=100)
    content_name: str = Field(min_length=2, max_length=100)
    target_count: int = Field(ge=1)
    deadline: datetime | None = None


PrayerSessionCreate = Annotated[
    Union[QuranSessionCreate, DrussSessionCreate, WirdSessionCreate],
    Field(discriminator="session_type"),
]


# ---------------------------------------------------------------------------
# Schéma de mise à jour
# ---------------------------------------------------------------------------

class PrayerSessionUpdate(BaseModel):
    title: str | None = None
    content_name: str | None = None
    target_count: int | None = None
    deadline: datetime | None = None

    @field_validator("target_count")
    @classmethod
    def objectif_positif(cls, v: int | None) -> int | None:
        if v is not None and v <= 0:
            raise ValueError("L'objectif doit être supérieur à 0")
        return v


# ---------------------------------------------------------------------------
# Schémas de lecture
# ---------------------------------------------------------------------------

class SessionCreator(BaseModel):
    user_id: uuid.UUID = Field(validation_alias=AliasChoices('user_id', 'id'))
    full_name: str
    model_config = {"from_attributes": True}


class PrayerSessionRead(BaseModel):
    id: uuid.UUID
    community_id: uuid.UUID
    session_type: SessionType
    title: str
    status: SessionStatus
    deadline: datetime | None
    created_by: uuid.UUID | None
    created_at: datetime
    khatm_repetitions: int | None
    content_name: str | None
    target_count: int | None
    creator: SessionCreator | None = None

    model_config = {"from_attributes": True}


class JuzAssignmentRead(BaseModel):
    id: uuid.UUID
    juz_number: int
    repetition_index: int
    user_id: uuid.UUID | None
    user_full_name: str | None
    completed: bool
    reserved_at: datetime | None
    completed_at: datetime | None
    user_left_at: datetime | None = None      # community-level
    session_left_at: datetime | None = None   # session-level (set when member leaves session)


class ContributionSummary(BaseModel):
    user_id: uuid.UUID
    full_name: str
    reserved_count: int
    completed_count: int
    left_at: datetime | None = None           # community-level
    session_left_at: datetime | None = None   # session-level (set when member leaves session)


class PrayerSessionDetail(PrayerSessionRead):
    # Stats DRUSS/WIRD
    total_pledged: int | None
    total_completed: int | None
    completion_percentage: float
    contributions: list[ContributionSummary]

    # Stats QURAN
    juz_total: int | None
    juz_reserved: int | None
    juz_completed: int | None
    juz_assignments: list[JuzAssignmentRead]

    # Données propres au membre courant
    my_contribution: ContributionRead | None
    my_juz_count: int | None


# ---------------------------------------------------------------------------
# Schémas pour les endpoints juz
# ---------------------------------------------------------------------------

class JuzActionRequest(BaseModel):
    juz_ids: list[uuid.UUID] = Field(min_length=1)


class LeaveSessionResponse(BaseModel):
    session_id: uuid.UUID
    session_type: Literal["quran", "druss", "wird"]
    preserved_count: int
    preserved_label: str
    released_count: int
    released_label: str
