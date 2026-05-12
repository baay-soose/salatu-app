import secrets
import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.deps import CurrentUser, DBSession
from app.models.community import Community, CommunityMember, MemberRole
from app.schemas.community import (
    CommunityCreate,
    CommunityDetail,
    CommunityJoin,
    CommunityRead,
    CommunityWithRole,
    MemberRead,
)

router = APIRouter(prefix="/communities", tags=["communities"])

# Alphabet sans caractères ambigus (0/O, 1/I/l)
_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _generate_invitation_code() -> str:
    return "".join(secrets.choice(_CODE_ALPHABET) for _ in range(8))


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


async def _require_membership(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: DBSession,
    *,
    require_admin: bool = False,
) -> CommunityMember:
    result = await db.execute(
        select(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user_id,
        )
    )
    membership = result.scalar_one_or_none()
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Communauté introuvable ou accès refusé",
        )
    if require_admin and membership.role != MemberRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Action réservée aux admins",
        )
    return membership


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post("", response_model=CommunityRead, status_code=status.HTTP_201_CREATED)
async def create_community(payload: CommunityCreate, db: DBSession, current_user: CurrentUser):
    while True:
        code = _generate_invitation_code()
        existing = await db.scalar(select(Community).where(Community.code_invitation == code))
        if not existing:
            break

    community = Community(
        nom=payload.nom,
        description=payload.description,
        admin_id=current_user.id,
        code_invitation=code,
    )
    db.add(community)
    await db.flush()  # obtenir community.id avant d'insérer le membre

    db.add(CommunityMember(
        user_id=current_user.id,
        community_id=community.id,
        role=MemberRole.admin,
    ))
    await db.commit()
    await db.refresh(community)
    return community


@router.get("", response_model=list[CommunityWithRole])
async def list_communities(db: DBSession, current_user: CurrentUser):
    rows = await db.execute(
        select(Community, CommunityMember.role)
        .join(
            CommunityMember,
            (CommunityMember.community_id == Community.id)
            & (CommunityMember.user_id == current_user.id),
        )
        .order_by(Community.created_at.desc())
    )
    return [
        CommunityWithRole(**CommunityRead.model_validate(c).model_dump(), current_user_role=role)
        for c, role in rows.all()
    ]


@router.get("/{community_id}", response_model=CommunityDetail)
async def get_community(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    my_membership = await _require_membership(community_id, current_user.id, db)

    result = await db.execute(
        select(Community)
        .options(selectinload(Community.members).selectinload(CommunityMember.user))
        .where(Community.id == community_id)
    )
    community = result.scalar_one()

    return CommunityDetail(
        **CommunityRead.model_validate(community).model_dump(),
        current_user_role=my_membership.role,
        member_count=len(community.members),
        members=[
            MemberRead(
                user_id=m.user_id,
                nom_complet=m.user.nom_complet,
                role=m.role,
                joined_at=m.joined_at,
            )
            for m in community.members
        ],
    )


@router.post("/join", response_model=CommunityWithRole)
async def join_community(payload: CommunityJoin, db: DBSession, current_user: CurrentUser):
    result = await db.execute(
        select(Community).where(
            Community.code_invitation == payload.code_invitation.upper()
        )
    )
    community = result.scalar_one_or_none()
    if not community:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Code d'invitation invalide",
        )

    already = await db.execute(
        select(CommunityMember).where(
            CommunityMember.user_id == current_user.id,
            CommunityMember.community_id == community.id,
        )
    )
    if already.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous êtes déjà membre de cette communauté",
        )

    member = CommunityMember(
        user_id=current_user.id,
        community_id=community.id,
        role=MemberRole.membre,
    )
    db.add(member)
    await db.commit()
    await db.refresh(community)

    return CommunityWithRole(
        **CommunityRead.model_validate(community).model_dump(),
        current_user_role=MemberRole.membre,
    )


@router.delete(
    "/{community_id}/members/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_member(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: DBSession,
    current_user: CurrentUser,
):
    await _require_membership(community_id, current_user.id, db, require_admin=True)

    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Un admin ne peut pas se retirer lui-même",
        )

    result = await db.execute(
        select(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user_id,
        )
    )
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Membre introuvable",
        )

    await db.delete(target)
    await db.commit()
