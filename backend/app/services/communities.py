import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.community import CommunityMember, MemberRole


async def require_membership(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
    *,
    require_admin: bool = False,
) -> CommunityMember:
    result = await db.execute(
        select(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user_id,
            CommunityMember.left_at.is_(None),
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


async def compute_leave_impact(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
):
    from app.models.contribution import Contribution
    from app.models.juz_assignment import JuzAssignment
    from app.models.prayer_session import PrayerSession, SessionStatus, SessionType
    from app.schemas.community import (
        BlockingReservation,
        LeaveImpactResponse,
        PromotableMember,
        SessionImpact,
    )

    membership = await require_membership(community_id, user_id, db)

    # Count other active members
    other_active_count = (await db.scalar(
        select(func.count()).select_from(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.left_at.is_(None),
            CommunityMember.user_id != user_id,
        )
    )) or 0
    is_last_member = other_active_count == 0

    # Determine admin status
    if membership.role == MemberRole.admin:
        admin_count = (await db.scalar(
            select(func.count()).select_from(CommunityMember).where(
                CommunityMember.community_id == community_id,
                CommunityMember.role == MemberRole.admin,
                CommunityMember.left_at.is_(None),
            )
        )) or 0
        is_last_admin = admin_count <= 1
    else:
        is_last_admin = False

    # Compute session impacts and blocking reservations
    active_sessions_result = await db.execute(
        select(PrayerSession).where(
            PrayerSession.community_id == community_id,
            PrayerSession.status == SessionStatus.active,
        )
    )
    active_sessions = active_sessions_result.scalars().all()

    blocking: list[BlockingReservation] = []
    impacts: list[SessionImpact] = []

    for session in active_sessions:
        if session.session_type == SessionType.QURAN:
            reserved_count = (await db.scalar(
                select(func.count()).select_from(JuzAssignment).where(
                    JuzAssignment.session_id == session.id,
                    JuzAssignment.user_id == user_id,
                    JuzAssignment.completed == False,  # noqa: E712
                )
            )) or 0
            completed_count = (await db.scalar(
                select(func.count()).select_from(JuzAssignment).where(
                    JuzAssignment.session_id == session.id,
                    JuzAssignment.user_id == user_id,
                    JuzAssignment.completed == True,  # noqa: E712
                )
            )) or 0
            if reserved_count > 0:
                blocking.append(BlockingReservation(
                    session_id=session.id,
                    session_title=session.title,
                    reserved_count=reserved_count,
                    completed_count=completed_count,
                    session_type="quran",
                ))
            if reserved_count + completed_count > 0:
                impacts.append(SessionImpact(
                    session_id=session.id,
                    session_title=session.title,
                    reserved_count=reserved_count,
                    completed_count=completed_count,
                ))
        else:
            contrib = await db.scalar(
                select(Contribution).where(
                    Contribution.session_id == session.id,
                    Contribution.user_id == user_id,
                    Contribution.left_at.is_(None),  # only active contributions
                )
            )
            if contrib:
                pending = contrib.reserved_count - contrib.completed_count
                if pending > 0:
                    blocking.append(BlockingReservation(
                        session_id=session.id,
                        session_title=session.title,
                        reserved_count=pending,
                        completed_count=contrib.completed_count,
                        session_type=session.session_type.value,
                    ))
                if contrib.reserved_count > 0 or contrib.completed_count > 0:
                    impacts.append(SessionImpact(
                        session_id=session.id,
                        session_title=session.title,
                        reserved_count=contrib.reserved_count,
                        completed_count=contrib.completed_count,
                    ))

    # Determine blocking reason (reservations take priority)
    if blocking:
        blocking_reason = "active_reservations"
    elif is_last_admin and not is_last_member:
        blocking_reason = "admin"
    else:
        blocking_reason = None

    can_leave = blocking_reason is None

    # Fetch promotable members only when needed
    promotable_members: list[PromotableMember] = []
    if is_last_admin and not is_last_member:
        promotable_result = await db.execute(
            select(CommunityMember)
            .options(selectinload(CommunityMember.user))
            .where(
                CommunityMember.community_id == community_id,
                CommunityMember.role == MemberRole.membre,
                CommunityMember.left_at.is_(None),
            )
            .order_by(CommunityMember.joined_at)
        )
        for m in promotable_result.scalars().all():
            promotable_members.append(PromotableMember(
                user_id=m.user_id,
                full_name=m.user.full_name,
                joined_at=m.joined_at,
            ))

    return LeaveImpactResponse(
        can_leave=can_leave,
        blocking_reason=blocking_reason,
        active_reservations=blocking,
        session_impacts=impacts,
        is_last_admin=is_last_admin,
        is_last_member=is_last_member,
        promotable_members=promotable_members,
        community_becomes_inactive=is_last_member,
    )
