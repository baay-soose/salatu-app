import secrets
import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.core.deps import CurrentUser, DBSession
from app.models.community import Community, CommunityMember, MemberRole
from app.schemas.community import (
    CommunityCreate,
    CommunityDetail,
    CommunityJoin,
    CommunityRead,
    CommunityUpdate,
    CommunityWithRole,
    MemberRead,
)
from app.services.communities import require_membership

router = APIRouter(prefix="/communities", tags=["communities"])

_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _generate_invitation_code() -> str:
    return "".join(secrets.choice(_CODE_ALPHABET) for _ in range(8))


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post("", response_model=CommunityRead, status_code=status.HTTP_201_CREATED)
async def create_community(payload: CommunityCreate, db: DBSession, current_user: CurrentUser):
    while True:
        code = _generate_invitation_code()
        existing = await db.scalar(select(Community).where(Community.invitation_code == code))
        if not existing:
            break

    community = Community(
        name=payload.name,
        description=payload.description,
        admin_id=current_user.id,
        invitation_code=code,
    )
    db.add(community)
    await db.flush()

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
    member_count_sq = (
        select(func.count())
        .select_from(CommunityMember)
        .where(CommunityMember.community_id == Community.id)
        .correlate(Community)
        .scalar_subquery()
    )
    rows = await db.execute(
        select(Community, CommunityMember.role, member_count_sq.label("member_count"))
        .join(
            CommunityMember,
            (CommunityMember.community_id == Community.id)
            & (CommunityMember.user_id == current_user.id),
        )
        .order_by(Community.created_at.desc())
    )
    return [
        CommunityWithRole(**CommunityRead.model_validate(c).model_dump(), current_user_role=role, member_count=count)
        for c, role, count in rows.all()
    ]


@router.get("/{community_id}", response_model=CommunityDetail)
async def get_community(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    my_membership = await require_membership(community_id, current_user.id, db)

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
                full_name=m.user.full_name,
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
            Community.invitation_code == payload.invitation_code.upper()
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

    db.add(CommunityMember(
        user_id=current_user.id,
        community_id=community.id,
        role=MemberRole.membre,
    ))
    await db.commit()
    await db.refresh(community)

    return CommunityWithRole(
        **CommunityRead.model_validate(community).model_dump(),
        current_user_role=MemberRole.membre,
    )


@router.post("/{community_id}/leave", status_code=status.HTTP_204_NO_CONTENT)
async def leave_community(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    membership = await require_membership(community_id, current_user.id, db)

    if membership.role == MemberRole.admin:
        admin_count = await db.scalar(
            select(func.count()).select_from(CommunityMember).where(
                CommunityMember.community_id == community_id,
                CommunityMember.role == MemberRole.admin,
            )
        )
        if admin_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Promouvez un autre membre comme administrateur avant de quitter",
            )

    await db.delete(membership)
    await db.commit()


@router.patch("/{community_id}", response_model=CommunityRead)
async def update_community(
    community_id: uuid.UUID,
    payload: CommunityUpdate,
    db: DBSession,
    current_user: CurrentUser,
):
    await require_membership(community_id, current_user.id, db, require_admin=True)

    result = await db.execute(select(Community).where(Community.id == community_id))
    community = result.scalar_one_or_none()
    if not community:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Communauté introuvable")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(community, field, value)

    await db.commit()
    await db.refresh(community)
    return community


@router.delete("/{community_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_community(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    await require_membership(community_id, current_user.id, db, require_admin=True)

    result = await db.execute(select(Community).where(Community.id == community_id))
    community = result.scalar_one_or_none()
    if not community:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Communauté introuvable")

    await db.delete(community)
    await db.commit()


@router.delete("/{community_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_member(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: DBSession,
    current_user: CurrentUser,
):
    await require_membership(community_id, current_user.id, db, require_admin=True)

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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membre introuvable")

    await db.delete(target)
    await db.commit()
