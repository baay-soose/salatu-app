import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from app.core.deps import CurrentUser, DBSession
from app.models.contribution import Contribution
from app.models.notification import NotificationType
from app.models.prayer_session import PrayerSession, SessionStatus, SessionType
from app.schemas.contribution import AddPledgeRequest, ContributionRead, ProgressIncrementRequest, ReserveRequest
from app.services.communities import require_membership
from app.services.notification_service import create_notifications_bulk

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

    # Only the active contribution counts toward the occupied pool
    active_contrib = await db.scalar(
        select(Contribution).where(
            Contribution.session_id == session_id,
            Contribution.user_id == current_user.id,
            Contribution.left_at.is_(None),
        )
    )

    current_user_reserve = active_contrib.reserved_count if active_contrib else 0
    disponible = session.target_count - total_reserved + current_user_reserve

    if payload.count > disponible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Réservation refusée : {disponible} place(s) disponible(s) "
                f"sur {session.target_count}"
            ),
        )

    if active_contrib:
        active_contrib.reserved_count = payload.count
        # Invariant: completed_count cannot exceed reserved_count
        if active_contrib.completed_count > payload.count:
            active_contrib.completed_count = payload.count
        contrib = active_contrib
    else:
        # No active contribution — create new (first-time or re-engagement after leave)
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
    payload: ProgressIncrementRequest,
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

    new_completed = contrib.completed_count + payload.increment
    if new_completed > contrib.reserved_count:
        remaining = contrib.reserved_count - contrib.completed_count
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Incrément ({payload.increment}) dépasse l'engagement restant ({remaining})"
            ),
        )

    # Milestone check (before updating so we can compute before/after)
    old_completed = contrib.completed_count
    total_before = await db.scalar(
        select(func.coalesce(func.sum(Contribution.completed_count), 0))
        .where(Contribution.session_id == session_id)
    ) or 0
    total_after = total_before - old_completed + new_completed

    contrib.completed_count = new_completed

    if session.target_count:
        pct_before = total_before / session.target_count * 100
        pct_after = total_after / session.target_count * 100

        notif_type: str | None = None
        notif_title = ""
        notif_body = ""

        if pct_before < 100 and pct_after >= 100:
            notif_type = NotificationType.OBJECTIVE_REACHED
            notif_title = "Objectif atteint!"
            notif_body = f"La session « {session.title} » a atteint son objectif!"
        elif pct_before < 75 and pct_after >= 75:
            notif_type = NotificationType.MILESTONE_75
            notif_title = "Étape 75% atteinte!"
            notif_body = f"La session « {session.title} » a dépassé 75% de son objectif."
        elif pct_before < 50 and pct_after >= 50:
            notif_type = NotificationType.MILESTONE_50
            notif_title = "Étape 50% atteinte!"
            notif_body = f"La session « {session.title} » a dépassé 50% de son objectif."

        if notif_type is not None:
            contributors_result = await db.execute(
                select(Contribution.user_id).distinct()
                .where(Contribution.session_id == session_id)
                .where(Contribution.left_at.is_(None))
            )
            contributor_ids = [row[0] for row in contributors_result.all()]
            if contributor_ids:
                await create_notifications_bulk(
                    db,
                    user_ids=contributor_ids,
                    type=notif_type,
                    title=notif_title,
                    body=notif_body,
                    link=f"/sessions/{session_id}",
                )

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
