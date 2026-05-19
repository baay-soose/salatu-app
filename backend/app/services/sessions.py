from __future__ import annotations

import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.datetime_utils import utcnow_naive
from app.models.contribution import Contribution
from app.models.juz_assignment import JuzAssignment
from app.models.prayer_session import PrayerSession, SessionType
from app.schemas.prayer_session import LeaveSessionResponse


def _session_vocab(session_type: SessionType) -> dict[str, str]:
    if session_type == SessionType.WIRD:
        return {"completed": "récitations complétées", "released": "récitations libérées"}
    return {"completed": "lectures complétées", "released": "lectures libérées"}


async def leave_quran_session(
    session: PrayerSession,
    user_id: uuid.UUID,
    db: AsyncSession,
) -> LeaveSessionResponse:
    result = await db.execute(
        select(JuzAssignment).where(
            JuzAssignment.session_id == session.id,
            JuzAssignment.user_id == user_id,
            JuzAssignment.left_at.is_(None),
        )
    )
    juz_list = result.scalars().all()

    if not juz_list:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous n'avez aucune participation active à cette session",
        )

    now = utcnow_naive()
    completed_count = 0
    released_count = 0

    for juz in juz_list:
        if juz.completed:
            juz.left_at = now
            completed_count += 1
        else:
            juz.user_id = None
            juz.reserved_at = None
            released_count += 1

    await db.commit()

    return LeaveSessionResponse(
        session_id=session.id,
        session_type="quran",
        preserved_count=completed_count,
        preserved_label="juz lus",
        released_count=released_count,
        released_label="juz libérés",
    )


async def leave_druss_wird_session(
    session: PrayerSession,
    user_id: uuid.UUID,
    db: AsyncSession,
) -> LeaveSessionResponse:
    contribution = await db.scalar(
        select(Contribution).where(
            Contribution.session_id == session.id,
            Contribution.user_id == user_id,
            Contribution.left_at.is_(None),
        )
    )

    if not contribution:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous n'avez aucune contribution active à cette session",
        )

    released = contribution.reserved_count - contribution.completed_count
    preserved = contribution.completed_count

    contribution.left_at = utcnow_naive()

    await db.commit()

    vocab = _session_vocab(session.session_type)

    return LeaveSessionResponse(
        session_id=session.id,
        session_type=session.session_type.value,
        preserved_count=preserved,
        preserved_label=vocab["completed"],
        released_count=released,
        released_label=vocab["released"],
    )
