import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, field_validator


class UserCreate(BaseModel):
    email: EmailStr
    nom_complet: str
    mot_de_passe: str

    @field_validator("mot_de_passe")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Le mot de passe doit contenir au moins 8 caractères")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    mot_de_passe: str


class UserRead(BaseModel):
    id: uuid.UUID
    email: str
    nom_complet: str
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    nom_complet: str | None = None
    mot_de_passe: str | None = None
