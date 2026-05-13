import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.community import MemberRole


class CommunityCreate(BaseModel):
    name: str
    description: str | None = None


class CommunityUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class CommunityJoin(BaseModel):
    invitation_code: str


class CommunityRead(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    admin_id: uuid.UUID
    invitation_code: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CommunityWithRole(CommunityRead):
    """CommunityRead enrichi du rôle de l'utilisateur courant et du nombre de membres."""
    current_user_role: MemberRole
    member_count: int = 0


class MemberRead(BaseModel):
    """Résumé d'un membre visible dans le détail d'une communauté."""
    user_id: uuid.UUID
    full_name: str
    role: MemberRole
    joined_at: datetime


class CommunityDetail(CommunityWithRole):
    """Vue détaillée d'une communauté avec la liste de ses membres."""
    member_count: int
    members: list[MemberRead]
