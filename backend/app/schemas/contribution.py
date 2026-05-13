import uuid
from datetime import datetime

from pydantic import BaseModel, field_validator


class ReserveRequest(BaseModel):
    montant: int

    @field_validator("montant")
    @classmethod
    def montant_non_negatif(cls, v: int) -> int:
        if v < 0:
            raise ValueError("Le montant doit être positif ou nul")
        return v


class ProgressUpdateRequest(BaseModel):
    montant_complete: int

    @field_validator("montant_complete")
    @classmethod
    def montant_non_negatif(cls, v: int) -> int:
        if v < 0:
            raise ValueError("Le montant doit être positif ou nul")
        return v


class ContributionRead(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    user_id: uuid.UUID
    montant_reserve: int
    montant_complete: int
    updated_at: datetime

    model_config = {"from_attributes": True}
