import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from app.core.deps import CurrentUser, DBSession
from app.models.contribution import Contribution
from app.models.prayer_session import PrayerSession, SessionStatus, SessionType
from app.schemas.contribution import AddPledgeRequest, ContributionRead, ProgressUpdateRequest, ReserveRequest
from app.services.communities import require_membership

router = APIRouter(tags=["contributions"])


async def _get_active_session(session_id: uuid.UUID, db: DBSession) -> PrayerSession:
    """Charge la session avec un verrou exclusif et vérifie qu'elle est active."""
    # SELECT FOR UPDATE : verrou ligne en PostgreSQL (ignoré silencieusement par SQLite).
    # Le test de concurrence n'est fiable qu'avec PostgreSQL.
    result = await db.execute(
        select(PrayerSession).where(PrayerSession.id == session_id).with_for_update()
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session introuvable")
    if session.status != SessionStatus.active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Opération impossible sur une session non active",
        )
    return session


@router.post("/sessions/{session_id}/reserve", response_model=ContributionRead)
async def reserve(session_id: uuid.UUID, payload: ReserveRequest, db: DBSession, current_user: CurrentUser):
    session = await _get_active_session(session_id, db)
    if session.session_type == SessionType.QURAN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pour une session Coran, utiliser POST /sessions/{id}/juz/reserve",
        )
    await require_membership(session.community_id, current_user.id, db)

    # Only active contributions count towards the occupied pool
    total_reserved = await db.scalar(
        select(func.coalesce(func.sum(Contribution.reserved_count), 0)).where(
            Contribution.session_id == session_id,
            Contribution.left_at.is_(None),
        )
    )

    existing = await db.scalar(
        select(Contribution).where(
            Contribution.session_id == session_id,
            Contribution.user_id == current_user.id,
        )
    )

    # If existing contribution is active, its reserved_count is already in total_reserved
    current_user_reserve = existing.reserved_count if existing and existing.left_at is None else 0
    disponible = session.target_count - total_reserved + current_user_reserve

    if payload.count > disponible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Réservation refusée : {disponible} place(s) disponible(s) "
                f"sur {session.target_count}"
            ),
        )

    if existing:
        if existing.left_at is not None:
            # Re-engagement after leaving: reactivate the contribution
            existing.left_at = None
        existing.reserved_count = payload.count
        # Invariant: completed_count cannot exceed reserved_count
        if existing.completed_count > payload.count:
            existing.completed_count = payload.count
        contrib = existing
    else:
        contrib = Contribution(
            session_id=session_id,
            user_id=current_user.id,
            reserved_count=payload.count,
            completed_count=0,
        )
        db.add(contrib)

    await db.commit()
    await db.refresh(contrib)
    return contrib


@router.patch("/sessions/{session_id}/progress", response_model=ContributionRead)
async def update_progress(
    session_id: uuid.UUID,
    payload: ProgressUpdateRequest,
    db: DBSession,
    current_user: CurrentUser,
):
    session = await _get_active_session(session_id, db)
    if session.session_type == SessionType.QURAN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pour une session Coran, utiliser POST /sessions/{id}/juz/complete",
        )
    await require_membership(session.community_id, current_user.id, db)

    contrib = await db.scalar(
        select(Contribution).where(
            Contribution.session_id == session_id,
            Contribution.user_id == current_user.id,
            Contribution.left_at.is_(None),
        )
    )
    if not contrib:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Aucune réservation trouvée pour cette session",
        )

    if payload.completed_count > contrib.reserved_count:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"completed_count ({payload.completed_count}) "
                f"> reserved_count ({contrib.reserved_count})"
            ),
        )

    contrib.completed_count = payload.completed_count
    await db.commit()
    await db.refresh(contrib)
    return contrib


@router.post("/sessions/{session_id}/pledge/add", response_model=ContributionRead)
async def add_to_pledge(
    session_id: uuid.UUID,
    payload: AddPledgeRequest,
    db: DBSession,
    current_user: CurrentUser,
):
    session = await _get_active_session(session_id, db)
    if session.session_type == SessionType.QURAN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pour une session Coran, utiliser POST /sessions/{id}/juz/reserve",
        )
    await require_membership(session.community_id, current_user.id, db)

    contrib = await db.scalar(
        select(Contribution)
        .where(
            Contribution.session_id == session_id,
            Contribution.user_id == current_user.id,
            Contribution.left_at.is_(None),
        )
        .with_for_update()
    )
    if not contrib:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous devez d'abord vous engager avant d'ajouter à votre engagement",
        )

    total_pledged = await db.scalar(
        select(func.coalesce(func.sum(Contribution.reserved_count), 0)).where(
            Contribution.session_id == session_id,
            Contribution.left_at.is_(None),
        )
    )
    available = (session.target_count or 0) - total_pledged

    if payload.additional_count > available:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Réservation refusée : il ne reste que {available} place(s) disponible(s) "
                f"sur {session.target_count}"
            ),
        )

    contrib.reserved_count += payload.additional_count
    await db.commit()
    await db.refresh(contrib)
    return contrib
