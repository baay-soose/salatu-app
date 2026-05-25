import secrets
import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import selectinload

from app.core.datetime_utils import utcnow_naive
from app.core.deps import CurrentUser, DBSession
from app.models.community import Community, CommunityMember, MemberRole
from app.schemas.community import (
    CommunityCreate,
    CommunityDetail,
    CommunityJoin,
    CommunityRead,
    CommunityUpdate,
    CommunityWithRole,
    LeaveImpactResponse,
    MemberRead,
)
from app.models.notification import NotificationType
from app.services.communities import compute_leave_impact, require_membership
from app.services.notification_service import create_notification, create_notifications_bulk

router = APIRouter(prefix="/communities", tags=["communities"])

_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _generate_invitation_code() -> str:
    return "".join(secrets.choice(_CODE_ALPHABET) for _ in range(8))


# ---------------------------------------------------------------------------
# CRUD communautés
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
        .where(
            CommunityMember.community_id == Community.id,
            CommunityMember.left_at.is_(None),
        )
        .correlate(Community)
        .scalar_subquery()
    )
    rows = await db.execute(
        select(Community, CommunityMember.role, member_count_sq.label("member_count"))
        .join(
            CommunityMember,
            (CommunityMember.community_id == Community.id)
            & (CommunityMember.user_id == current_user.id)
            & (CommunityMember.left_at.is_(None)),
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

    active_members = [m for m in community.members if m.left_at is None]

    return CommunityDetail(
        **CommunityRead.model_validate(community).model_dump(),
        current_user_role=my_membership.role,
        member_count=len(active_members),
        members=[
            MemberRead(
                user_id=m.user_id,
                full_name=m.user.full_name,
                role=m.role,
                joined_at=m.joined_at,
                left_at=m.left_at,
            )
            for m in active_members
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
    existing = already.scalar_one_or_none()
    is_new = existing is None
    if existing:
        if existing.left_at is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Vous êtes déjà membre de cette communauté",
            )
        existing.left_at = None
    else:
        db.add(CommunityMember(
            user_id=current_user.id,
            community_id=community.id,
            role=MemberRole.membre,
        ))

    if is_new:
        admins_result = await db.execute(
            select(CommunityMember.user_id)
            .where(CommunityMember.community_id == community.id)
            .where(CommunityMember.role == MemberRole.admin)
            .where(CommunityMember.left_at.is_(None))
        )
        admin_ids = [row[0] for row in admins_result.all()]
        if admin_ids:
            await create_notifications_bulk(
                db,
                user_ids=admin_ids,
                type=NotificationType.NEW_MEMBER,
                title=f"Nouveau membre dans {community.name}",
                body=f"{current_user.full_name} a rejoint votre communauté.",
                link=f"/communities/{community.id}",
            )

    await db.commit()
    await db.refresh(community)

    member_count = await db.scalar(
        select(func.count()).select_from(CommunityMember).where(
            CommunityMember.community_id == community.id,
            CommunityMember.left_at.is_(None),
        )
    ) or 0

    role = existing.role if existing else MemberRole.membre

    return CommunityWithRole(
        **CommunityRead.model_validate(community).model_dump(),
        current_user_role=role,
        member_count=member_count,
    )


# ---------------------------------------------------------------------------
# Leave flow
# ---------------------------------------------------------------------------


@router.get("/{community_id}/leave-impact", response_model=LeaveImpactResponse)
async def get_leave_impact(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    return await compute_leave_impact(community_id, current_user.id, db)


@router.post("/{community_id}/leave", response_model=LeaveImpactResponse)
async def leave_community(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    impact = await compute_leave_impact(community_id, current_user.id, db)

    if not impact.can_leave:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=impact.model_dump(mode="json"),
        )

    membership = await require_membership(community_id, current_user.id, db)
    membership.left_at = utcnow_naive()
    await db.commit()

    return impact


# ---------------------------------------------------------------------------
# Admin management
# ---------------------------------------------------------------------------


@router.post(
    "/{community_id}/members/{user_id}/promote",
    response_model=MemberRead,
)
async def promote_member(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: DBSession,
    current_user: CurrentUser,
):
    await require_membership(community_id, current_user.id, db, require_admin=True)

    result = await db.execute(
        select(CommunityMember)
        .options(selectinload(CommunityMember.user))
        .where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user_id,
            CommunityMember.left_at.is_(None),
        )
    )
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membre introuvable")

    if target.role == MemberRole.admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce membre est déjà admin",
        )

    target.role = MemberRole.admin

    comm_obj = await db.scalar(select(Community).where(Community.id == community_id))
    if comm_obj:
        await create_notification(
            db,
            user_id=user_id,
            type=NotificationType.MEMBER_PROMOTED,
            title="Vous êtes maintenant admin",
            body=f"Vous avez été promu admin de la communauté « {comm_obj.name} ».",
            link=f"/communities/{community_id}",
        )
        other_result = await db.execute(
            select(CommunityMember.user_id)
            .where(CommunityMember.community_id == community_id)
            .where(CommunityMember.user_id != user_id)
            .where(CommunityMember.left_at.is_(None))
        )
        other_ids = [row[0] for row in other_result.all()]
        if other_ids:
            await create_notifications_bulk(
                db,
                user_ids=other_ids,
                type=NotificationType.NEW_ADMIN,
                title=f"Nouvel admin dans {comm_obj.name}",
                body=f"{target.user.full_name} est maintenant admin de votre communauté.",
                link=f"/communities/{community_id}",
            )

    await db.commit()

    return MemberRead(
        user_id=target.user_id,
        full_name=target.user.full_name,
        role=target.role,
        joined_at=target.joined_at,
        left_at=target.left_at,
    )


@router.post(
    "/{community_id}/members/{user_id}/demote",
    response_model=MemberRead,
)
async def demote_member(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: DBSession,
    current_user: CurrentUser,
):
    await require_membership(community_id, current_user.id, db, require_admin=True)

    result = await db.execute(
        select(CommunityMember)
        .options(selectinload(CommunityMember.user))
        .where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user_id,
            CommunityMember.left_at.is_(None),
        )
    )
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membre introuvable")

    if target.role != MemberRole.admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce membre n'est pas admin",
        )

    other_admin_count = (await db.scalar(
        select(func.count()).select_from(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.role == MemberRole.admin,
            CommunityMember.left_at.is_(None),
            CommunityMember.user_id != user_id,
        )
    )) or 0

    if other_admin_count == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Impossible de rétrograder le dernier admin. Promouvez un autre membre d'abord.",
        )

    target.role = MemberRole.membre
    await db.commit()

    return MemberRead(
        user_id=target.user_id,
        full_name=target.user.full_name,
        role=target.role,
        joined_at=target.joined_at,
        left_at=target.left_at,
    )


# ---------------------------------------------------------------------------
# Modifier / supprimer la communauté
# ---------------------------------------------------------------------------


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
    await db.execute(delete(Community).where(Community.id == community_id))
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
            CommunityMember.left_at.is_(None),
        )
    )
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membre introuvable")

    target.left_at = utcnow_naive()

    comm_obj = await db.scalar(select(Community).where(Community.id == community_id))
    if comm_obj:
        await create_notification(
            db,
            user_id=user_id,
            type=NotificationType.MEMBER_REMOVED,
            title="Vous avez été retiré d'une communauté",
            body=f"Vous avez été retiré de la communauté « {comm_obj.name} ».",
            link=None,
        )

    await db.commit()
