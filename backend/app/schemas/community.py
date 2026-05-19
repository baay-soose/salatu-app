import uuid
from datetime import datetime
from typing import Literal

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
    admin_id: uuid.UUID | None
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
    left_at: datetime | None = None


class CommunityDetail(CommunityWithRole):
    """Vue détaillée d'une communauté avec la liste de ses membres."""
    member_count: int
    members: list[MemberRead]


class BlockingReservation(BaseModel):
    session_id: uuid.UUID
    session_title: str
    reserved_count: int    # pending (blocking) count
    completed_count: int = 0
    session_type: str = "wird"


class SessionImpact(BaseModel):
    session_id: uuid.UUID
    session_title: str
    reserved_count: int
    completed_count: int


class PromotableMember(BaseModel):
    user_id: uuid.UUID
    full_name: str
    joined_at: datetime


class LeaveImpactResponse(BaseModel):
    can_leave: bool
    blocking_reason: Literal["admin", "active_reservations"] | None = None
    active_reservations: list[BlockingReservation] = []
    session_impacts: list[SessionImpact] = []
    is_last_admin: bool = False
    is_last_member: bool = False
    promotable_members: list[PromotableMember] = []
    community_becomes_inactive: bool = False
