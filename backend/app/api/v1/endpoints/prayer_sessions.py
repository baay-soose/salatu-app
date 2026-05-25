from __future__ import annotations

import uuid
from datetime import datetime
from app.core.datetime_utils import utcnow_naive

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import selectinload

from app.core.deps import CurrentUser, DBSession
from app.models.community import Community, CommunityMember
from app.models.notification import NotificationType
from app.models.contribution import Contribution
from app.models.juz_assignment import JuzAssignment
from app.models.prayer_session import PrayerSession, SessionStatus, SessionType
from app.schemas.prayer_session import (
    ContributionSummary,
    JuzActionRequest,
    JuzAssignmentRead,
    LeaveSessionResponse,
    PrayerSessionCreate,
    PrayerSessionDetail,
    PrayerSessionRead,
    PrayerSessionUpdate,
    QuranSessionCreate,
)
from app.services.communities import require_membership
from app.services.notification_service import create_notifications_bulk
from app.services.sessions import leave_druss_wird_session, leave_quran_session

router = APIRouter(tags=["sessions"])


async def _get_session_or_404(session_id: uuid.UUID, db: DBSession) -> PrayerSession:
    result = await db.execute(
        select(PrayerSession).where(PrayerSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session introuvable")
    return session


def _build_juz_read(
    j: JuzAssignment,
    left_at_map: dict[uuid.UUID, datetime | None] | None = None,
) -> JuzAssignmentRead:
    user_left_at = None
    if left_at_map is not None and j.user_id is not None:
        user_left_at = left_at_map.get(j.user_id)
    return JuzAssignmentRead(
        id=j.id,
        juz_number=j.juz_number,
        repetition_index=j.repetition_index,
        user_id=j.user_id,
        user_full_name=j.user.full_name if j.user else None,
        completed=j.completed,
        reserved_at=j.reserved_at,
        completed_at=j.completed_at,
        user_left_at=user_left_at,
        session_left_at=j.left_at,
    )


# ---------------------------------------------------------------------------
# CRUD sessions
# ---------------------------------------------------------------------------

@router.post(
    "/communities/{community_id}/sessions",
    response_model=PrayerSessionRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_session(
    community_id: uuid.UUID,
    payload: PrayerSessionCreate,
    db: DBSession,
    current_user: CurrentUser,
):
    await require_membership(community_id, current_user.id, db, require_admin=True)

    session = PrayerSession(
        community_id=community_id,
        session_type=payload.session_type,
        title=payload.title,
        deadline=payload.deadline,
        created_by=current_user.id,
    )

    if isinstance(payload, QuranSessionCreate):
        session.khatm_repetitions = payload.khatm_repetitions
    else:
        session.content_name = payload.content_name
        session.target_count = payload.target_count

    db.add(session)
    await db.flush()

    if isinstance(payload, QuranSessionCreate):
        for rep in range(1, payload.khatm_repetitions + 1):
            for juz in range(1, 31):
                db.add(JuzAssignment(
                    session_id=session.id,
                    juz_number=juz,
                    repetition_index=rep,
                ))

    community = await db.scalar(select(Community).where(Community.id == community_id))
    if community:
        notif_members_result = await db.execute(
            select(CommunityMember.user_id)
            .where(CommunityMember.community_id == community_id)
            .where(CommunityMember.user_id != current_user.id)
            .where(CommunityMember.left_at.is_(None))
        )
        notif_member_ids = [row[0] for row in notif_members_result.all()]
        if notif_member_ids:
            await create_notifications_bulk(
                db,
                user_ids=notif_member_ids,
                type=NotificationType.SESSION_CREATED,
                title=f"Nouvelle session : {session.title}",
                body=f"{current_user.full_name} a créé une nouvelle session dans « {community.name} ».",
                link=f"/sessions/{session.id}",
            )

    await db.commit()
    result = await db.execute(
        select(PrayerSession)
        .options(selectinload(PrayerSession.creator))
        .where(PrayerSession.id == session.id)
    )
    return result.scalar_one()


@router.get("/communities/{community_id}/sessions", response_model=list[PrayerSessionRead])
async def list_sessions(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    await require_membership(community_id, current_user.id, db)

    result = await db.execute(
        select(PrayerSession)
        .options(selectinload(PrayerSession.creator))
        .where(PrayerSession.community_id == community_id)
        .order_by(PrayerSession.created_at.desc())
    )
    return result.scalars().all()


@router.get("/sessions/{session_id}", response_model=PrayerSessionDetail)
async def get_session(session_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    result = await db.execute(
        select(PrayerSession)
        .options(
            selectinload(PrayerSession.creator),
            selectinload(PrayerSession.contributions).selectinload(Contribution.user),
            selectinload(PrayerSession.juz_assignments).selectinload(JuzAssignment.user),
        )
        .where(PrayerSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session introuvable")

    await require_membership(session.community_id, current_user.id, db)

    members_result = await db.execute(
        select(CommunityMember).where(CommunityMember.community_id == session.community_id)
    )
    left_at_map: dict[uuid.UUID, datetime | None] = {
        m.user_id: m.left_at for m in members_result.scalars().all()
    }

    base = PrayerSessionRead.model_validate(session).model_dump()

    if session.session_type == SessionType.QURAN:
        juz_total = len(session.juz_assignments)
        juz_reserved = sum(1 for j in session.juz_assignments if j.user_id is not None)
        juz_completed = sum(1 for j in session.juz_assignments if j.completed)
        completion_pct = round(juz_completed / juz_total * 100, 1) if juz_total else 0.0
        # Only count active (not-left) juz for the current user's indicator
        my_juz_count = sum(
            1 for j in session.juz_assignments
            if j.user_id == current_user.id and j.left_at is None
        )

        return PrayerSessionDetail(
            **base,
            total_pledged=None,
            total_completed=None,
            completion_percentage=completion_pct,
            contributions=[],
            juz_total=juz_total,
            juz_reserved=juz_reserved,
            juz_completed=juz_completed,
            juz_assignments=sorted(
                [_build_juz_read(j, left_at_map) for j in session.juz_assignments],
                key=lambda x: (x.repetition_index, x.juz_number),
            ),
            my_contribution=None,
            my_juz_count=my_juz_count,
        )
    else:
        # Only active (not-left) contributions count towards the pool
        total_pledged = sum(
            c.reserved_count for c in session.contributions if c.left_at is None
        )
        # All completed work counts, including from members who left the session
        total_completed = sum(c.completed_count for c in session.contributions)
        completion_pct = (
            round(total_completed / session.target_count * 100, 1)
            if session.target_count
            else 0.0
        )
        my_contrib_orm = next(
            (c for c in session.contributions
             if c.user_id == current_user.id and c.left_at is None),
            None,
        )
        from app.schemas.contribution import ContributionRead
        my_contribution = (
            ContributionRead.model_validate(my_contrib_orm) if my_contrib_orm else None
        )

        return PrayerSessionDetail(
            **base,
            total_pledged=total_pledged,
            total_completed=total_completed,
            completion_percentage=completion_pct,
            contributions=[
                ContributionSummary(
                    user_id=c.user_id,
                    full_name=c.user.full_name,
                    reserved_count=c.reserved_count,
                    completed_count=c.completed_count,
                    left_at=left_at_map.get(c.user_id),
                    session_left_at=c.left_at,
                )
                for c in session.contributions
            ],
            juz_total=None,
            juz_reserved=None,
            juz_completed=None,
            juz_assignments=[],
            my_contribution=my_contribution,
            my_juz_count=None,
        )


@router.patch("/sessions/{session_id}", response_model=PrayerSessionRead)
async def update_session(
    session_id: uuid.UUID,
    payload: PrayerSessionUpdate,
    db: DBSession,
    current_user: CurrentUser,
):
    session = await _get_session_or_404(session_id, db)
    await require_membership(session.community_id, current_user.id, db, require_admin=True)

    if session.session_type == SessionType.QURAN and payload.target_count is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="target_count n'est pas applicable pour une session Coran",
        )

    if payload.target_count is not None:
        total_reserved = await db.scalar(
            select(func.coalesce(func.sum(Contribution.reserved_count), 0)).where(
                Contribution.session_id == session_id,
                Contribution.left_at.is_(None),
            )
        )
        if payload.target_count < total_reserved:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"L'objectif ne peut pas être inférieur aux réservations actuelles "
                    f"({total_reserved})"
                ),
            )

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(session, field, value)

    await db.commit()
    result = await db.execute(
        select(PrayerSession)
        .options(selectinload(PrayerSession.creator))
        .where(PrayerSession.id == session_id)
    )
    return result.scalar_one()


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(session_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    session = await _get_session_or_404(session_id, db)
    await require_membership(session.community_id, current_user.id, db, require_admin=True)
    await db.execute(delete(PrayerSession).where(PrayerSession.id == session_id))
    await db.commit()


@router.post("/sessions/{session_id}/close", response_model=PrayerSessionRead)
async def close_session(session_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    session = await _get_session_or_404(session_id, db)
    await require_membership(session.community_id, current_user.id, db, require_admin=True)

    if session.status != SessionStatus.active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Seule une session active peut être clôturée",
        )

    session.status = SessionStatus.complete

    closed_members_result = await db.execute(
        select(CommunityMember.user_id)
        .where(CommunityMember.community_id == session.community_id)
        .where(CommunityMember.left_at.is_(None))
        .where(CommunityMember.user_id != current_user.id)
    )
    closed_member_ids = [row[0] for row in closed_members_result.all()]
    if closed_member_ids:
        await create_notifications_bulk(
            db,
            user_ids=closed_member_ids,
            type=NotificationType.SESSION_CLOSED,
            title="Une session est terminée",
            body=f"La session « {session.title} » a été clôturée.",
            link=f"/sessions/{session_id}",
        )

    await db.commit()
    result = await db.execute(
        select(PrayerSession)
        .options(selectinload(PrayerSession.creator))
        .where(PrayerSession.id == session_id)
    )
    return result.scalar_one()


# ---------------------------------------------------------------------------
# Endpoints Juz (QURAN uniquement)
# ---------------------------------------------------------------------------

async def _get_active_quran_session(session_id: uuid.UUID, db: DBSession) -> PrayerSession:
    result = await db.execute(
        select(PrayerSession).where(PrayerSession.id == session_id).with_for_update()
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session introuvable")
    if session.session_type != SessionType.QURAN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cet endpoint est réservé aux sessions de type Coran",
        )
    if session.status != SessionStatus.active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Opération impossible sur une session non active",
        )
    return session


@router.post("/sessions/{session_id}/juz/reserve", response_model=list[JuzAssignmentRead])
async def reserve_juz(
    session_id: uuid.UUID,
    payload: JuzActionRequest,
    db: DBSession,
    current_user: CurrentUser,
):
    session = await _get_active_quran_session(session_id, db)
    await require_membership(session.community_id, current_user.id, db)

    result = await db.execute(
        select(JuzAssignment)
        .where(
            JuzAssignment.session_id == session_id,
            JuzAssignment.id.in_(payload.juz_ids),
        )
        .with_for_update()
        .options(selectinload(JuzAssignment.user))
    )
    juz_list = result.scalars().all()

    if len(juz_list) != len(payload.juz_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Un ou plusieurs juz introuvables dans cette session",
        )

    already_taken = [j for j in juz_list if j.user_id is not None and j.user_id != current_user.id]
    if already_taken:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "message": "Certains juz sont déjà réservés",
                "juz_ids": [str(j.id) for j in already_taken],
            },
        )

    now = utcnow_naive()
    for j in juz_list:
        j.user_id = current_user.id
        j.reserved_at = now

    await db.commit()
    for j in juz_list:
        await db.refresh(j)

    # Recharger avec user pour user_full_name
    result = await db.execute(
        select(JuzAssignment)
        .where(JuzAssignment.id.in_(payload.juz_ids))
        .options(selectinload(JuzAssignment.user))
        .order_by(JuzAssignment.repetition_index, JuzAssignment.juz_number)
    )
    return [_build_juz_read(j) for j in result.scalars().all()]


@router.post("/sessions/{session_id}/juz/release", response_model=list[JuzAssignmentRead])
async def release_juz(
    session_id: uuid.UUID,
    payload: JuzActionRequest,
    db: DBSession,
    current_user: CurrentUser,
):
    session = await _get_active_quran_session(session_id, db)
    await require_membership(session.community_id, current_user.id, db)

    result = await db.execute(
        select(JuzAssignment)
        .where(
            JuzAssignment.session_id == session_id,
            JuzAssignment.id.in_(payload.juz_ids),
        )
        .with_for_update()
        .options(selectinload(JuzAssignment.user))
    )
    juz_list = result.scalars().all()

    if len(juz_list) != len(payload.juz_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Un ou plusieurs juz introuvables dans cette session",
        )

    not_owned = [j for j in juz_list if j.user_id != current_user.id]
    if not_owned:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez libérer que vos propres juz",
        )

    for j in juz_list:
        j.user_id = None
        j.reserved_at = None
        j.completed = False
        j.completed_at = None

    await db.commit()

    result = await db.execute(
        select(JuzAssignment)
        .where(JuzAssignment.id.in_(payload.juz_ids))
        .options(selectinload(JuzAssignment.user))
        .order_by(JuzAssignment.repetition_index, JuzAssignment.juz_number)
    )
    return [_build_juz_read(j) for j in result.scalars().all()]


@router.post("/sessions/{session_id}/juz/complete", response_model=list[JuzAssignmentRead])
async def complete_juz(
    session_id: uuid.UUID,
    payload: JuzActionRequest,
    db: DBSession,
    current_user: CurrentUser,
):
    session = await _get_active_quran_session(session_id, db)
    await require_membership(session.community_id, current_user.id, db)

    result = await db.execute(
        select(JuzAssignment)
        .where(
            JuzAssignment.session_id == session_id,
            JuzAssignment.id.in_(payload.juz_ids),
        )
        .with_for_update()
        .options(selectinload(JuzAssignment.user))
    )
    juz_list = result.scalars().all()

    if len(juz_list) != len(payload.juz_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Un ou plusieurs juz introuvables dans cette session",
        )

    not_owned = [j for j in juz_list if j.user_id != current_user.id]
    if not_owned:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez compléter que vos propres juz",
        )

    now = utcnow_naive()
    for j in juz_list:
        j.completed = True
        j.completed_at = now

    await db.commit()

    result = await db.execute(
        select(JuzAssignment)
        .where(JuzAssignment.id.in_(payload.juz_ids))
        .options(selectinload(JuzAssignment.user))
        .order_by(JuzAssignment.repetition_index, JuzAssignment.juz_number)
    )
    return [_build_juz_read(j) for j in result.scalars().all()]


@router.post("/sessions/{session_id}/leave", response_model=LeaveSessionResponse)
async def leave_session(
    session_id: uuid.UUID,
    db: DBSession,
    current_user: CurrentUser,
):
    """Quitter une session sans quitter la communauté.
    Druss/Wird: libère les réservations non complétées, préserve les complétions.
    Quran: libère les juz non lus, préserve les juz lus (user_id conservé).
    """
    session = await _get_session_or_404(session_id, db)
    await require_membership(session.community_id, current_user.id, db)

    if session.status != SessionStatus.active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Opération impossible sur une session non active",
        )

    if session.session_type == SessionType.QURAN:
        return await leave_quran_session(session, current_user.id, db)
    return await leave_druss_wird_session(session, current_user.id, db)


@router.post("/sessions/{session_id}/juz/uncomplete", response_model=list[JuzAssignmentRead])
async def uncomplete_juz(
    session_id: uuid.UUID,
    payload: JuzActionRequest,
    db: DBSession,
    current_user: CurrentUser,
):
    session = await _get_active_quran_session(session_id, db)
    await require_membership(session.community_id, current_user.id, db)

    result = await db.execute(
        select(JuzAssignment)
        .where(
            JuzAssignment.session_id == session_id,
            JuzAssignment.id.in_(payload.juz_ids),
        )
        .with_for_update()
        .options(selectinload(JuzAssignment.user))
    )
    juz_list = result.scalars().all()

    if len(juz_list) != len(payload.juz_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Un ou plusieurs juz introuvables dans cette session",
        )

    not_owned = [j for j in juz_list if j.user_id != current_user.id]
    if not_owned:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez décomplét er que vos propres juz",
        )

    not_completed = [j for j in juz_list if not j.completed]
    if not_completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ces juz ne sont pas marqués comme complétés",
        )

    for j in juz_list:
        j.completed = False
        j.completed_at = None

    await db.commit()

    result = await db.execute(
        select(JuzAssignment)
        .where(JuzAssignment.id.in_(payload.juz_ids))
        .options(selectinload(JuzAssignment.user))
        .order_by(JuzAssignment.repetition_index, JuzAssignment.juz_number)
    )
    return [_build_juz_read(j) for j in result.scalars().all()]
