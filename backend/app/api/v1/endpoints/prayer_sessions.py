import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import selectinload

from app.core.deps import CurrentUser, DBSession
from app.models.contribution import Contribution
from app.models.prayer_session import PrayerSession, SessionStatus
from app.schemas.prayer_session import (
    ContributionSummary,
    PrayerSessionCreate,
    PrayerSessionDetail,
    PrayerSessionRead,
    PrayerSessionUpdate,
)
from app.services.communities import require_membership

router = APIRouter(tags=["sessions"])


async def _get_session_or_404(session_id: uuid.UUID, db: DBSession) -> PrayerSession:
    result = await db.execute(
        select(PrayerSession).where(PrayerSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session introuvable")
    return session


# ---------------------------------------------------------------------------
# Endpoints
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
        title=payload.title,
        prayer_type=payload.prayer_type,
        target_count=payload.target_count,
        deadline=payload.deadline,
        created_by=current_user.id,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/communities/{community_id}/sessions", response_model=list[PrayerSessionRead])
async def list_sessions(community_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    await require_membership(community_id, current_user.id, db)

    result = await db.execute(
        select(PrayerSession)
        .where(PrayerSession.community_id == community_id)
        .order_by(PrayerSession.created_at.desc())
    )
    return result.scalars().all()


@router.get("/sessions/{session_id}", response_model=PrayerSessionDetail)
async def get_session(session_id: uuid.UUID, db: DBSession, current_user: CurrentUser):
    result = await db.execute(
        select(PrayerSession)
        .options(selectinload(PrayerSession.contributions).selectinload(Contribution.user))
        .where(PrayerSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session introuvable")

    await require_membership(session.community_id, current_user.id, db)

    total_reserved = sum(c.reserved_count for c in session.contributions)
    total_completed = sum(c.completed_count for c in session.contributions)
    completion_percentage = round(total_completed / session.target_count * 100, 1) if session.target_count else 0.0

    return PrayerSessionDetail(
        **PrayerSessionRead.model_validate(session).model_dump(),
        total_reserved=total_reserved,
        total_completed=total_completed,
        completion_percentage=completion_percentage,
        contributions=[
            ContributionSummary(
                user_id=c.user_id,
                full_name=c.user.full_name,
                reserved_count=c.reserved_count,
                completed_count=c.completed_count,
            )
            for c in session.contributions
        ],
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

    if payload.target_count is not None:
        total_reserved = await db.scalar(
            select(func.coalesce(func.sum(Contribution.reserved_count), 0)).where(
                Contribution.session_id == session_id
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
    await db.refresh(session)
    return session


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
    await db.commit()
    await db.refresh(session)
    return session
