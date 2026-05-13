import uuid

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from app.core.deps import CurrentUser, DBSession
from app.models.contribution import Contribution
from app.models.prayer_session import PrayerSession, SessionStatus
from app.schemas.contribution import ContributionRead, ProgressUpdateRequest, ReserveRequest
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
    await require_membership(session.community_id, current_user.id, db)

    # Somme totale des réservations existantes
    total_reserve = await db.scalar(
        select(func.coalesce(func.sum(Contribution.montant_reserve), 0)).where(
            Contribution.session_id == session_id
        )
    )

    existing = await db.scalar(
        select(Contribution).where(
            Contribution.session_id == session_id,
            Contribution.user_id == current_user.id,
        )
    )

    # Si l'utilisateur remplace sa réservation, on récupère la place qu'il libère
    current_user_reserve = existing.montant_reserve if existing else 0
    disponible = session.objectif_total - total_reserve + current_user_reserve

    if payload.montant > disponible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Réservation refusée : {disponible} place(s) disponible(s) "
                f"sur {session.objectif_total}"
            ),
        )

    if existing:
        existing.montant_reserve = payload.montant
        # Invariant : montant_complete ne peut pas dépasser montant_reserve
        if existing.montant_complete > payload.montant:
            existing.montant_complete = payload.montant
        contrib = existing
    else:
        contrib = Contribution(
            session_id=session_id,
            user_id=current_user.id,
            montant_reserve=payload.montant,
            montant_complete=0,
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
    await require_membership(session.community_id, current_user.id, db)

    contrib = await db.scalar(
        select(Contribution).where(
            Contribution.session_id == session_id,
            Contribution.user_id == current_user.id,
        )
    )
    if not contrib:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Aucune réservation trouvée pour cette session",
        )

    if payload.montant_complete > contrib.montant_reserve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"montant_complete ({payload.montant_complete}) "
                f"> montant_reserve ({contrib.montant_reserve})"
            ),
        )

    contrib.montant_complete = payload.montant_complete
    await db.commit()
    await db.refresh(contrib)
    return contrib
