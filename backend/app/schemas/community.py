import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.community import MemberRole


class CommunityCreate(BaseModel):
    nom: str
    description: str | None = None


class CommunityJoin(BaseModel):
    code_invitation: str


class CommunityRead(BaseModel):
    id: uuid.UUID
    nom: str
    description: str | None
    admin_id: uuid.UUID
    code_invitation: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CommunityWithRole(CommunityRead):
    """CommunityRead enrichi du rôle de l'utilisateur courant et du nombre de membres."""
    current_user_role: MemberRole
    member_count: int = 0


class MemberRead(BaseModel):
    """Résumé d'un membre visible dans le détail d'une communauté."""
    user_id: uuid.UUID
    nom_complet: str
    role: MemberRole
    joined_at: datetime


class CommunityDetail(CommunityWithRole):
    """Vue détaillée d'une communauté avec la liste de ses membres."""
    member_count: int
    members: list[MemberRead]
