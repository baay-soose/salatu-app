import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.community import MemberRole


class CommunityCreate(BaseModel):
    nom: str
    description: str | None = None


class CommunityRead(BaseModel):
    id: uuid.UUID
    nom: str
    description: str | None
    admin_id: uuid.UUID
    code_invitation: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CommunityJoin(BaseModel):
    code_invitation: str


class CommunityMemberRead(BaseModel):
    user_id: uuid.UUID
    community_id: uuid.UUID
    role: MemberRole
    joined_at: datetime

    model_config = {"from_attributes": True}
