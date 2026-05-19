import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class ReserveRequest(BaseModel):
    count: int

    @field_validator("count")
    @classmethod
    def count_non_negatif(cls, v: int) -> int:
        if v < 0:
            raise ValueError("Le montant doit être positif ou nul")
        return v


class ProgressIncrementRequest(BaseModel):
    increment: int = Field(gt=0, description="Nombre à ajouter au completed_count")


class AddPledgeRequest(BaseModel):
    additional_count: int = Field(ge=1)


class ContributionRead(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    user_id: uuid.UUID
    reserved_count: int
    completed_count: int
    updated_at: datetime

    model_config = {"from_attributes": True}
