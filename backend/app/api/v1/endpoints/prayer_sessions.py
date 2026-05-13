import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select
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
        titre=payload.titre,
        type_priere=payload.type_priere,
        objectif_total=payload.objectif_total,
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

    total_reserve = sum(c.montant_reserve for c in session.contributions)
    total_complete = sum(c.montant_complete for c in session.contributions)
    pourcentage = round(total_complete / session.objectif_total * 100, 1) if session.objectif_total else 0.0

    return PrayerSessionDetail(
        **PrayerSessionRead.model_validate(session).model_dump(),
        total_reserve=total_reserve,
        total_complete=total_complete,
        pourcentage=pourcentage,
        contributions=[
            ContributionSummary(
                user_id=c.user_id,
                nom_complet=c.user.nom_complet,
                montant_reserve=c.montant_reserve,
                montant_complete=c.montant_complete,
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

    if payload.objectif_total is not None:
        total_reserve = await db.scalar(
            select(func.coalesce(func.sum(Contribution.montant_reserve), 0)).where(
                Contribution.session_id == session_id
            )
        )
        if payload.objectif_total < total_reserve:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"L'objectif ne peut pas être inférieur aux réservations actuelles "
                    f"({total_reserve})"
                ),
            )

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(session, field, value)

    await db.commit()
    await db.refresh(session)
    return session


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
