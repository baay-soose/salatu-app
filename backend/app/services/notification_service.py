from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.datetime_utils import utcnow_naive
from app.models.notification import Notification


async def create_notification(
    db: AsyncSession,
    user_id: UUID,
    type: str,
    title: str,
    body: str,
    link: str | None = None,
) -> Notification:
    notification = Notification(
        user_id=user_id,
        type=type,
        title=title,
        body=body,
        link=link,
        created_at=utcnow_naive(),
    )
    db.add(notification)
    await db.flush()
    return notification


async def create_notifications_bulk(
    db: AsyncSession,
    user_ids: list[UUID],
    type: str,
    title: str,
    body: str,
    link: str | None = None,
) -> list[Notification]:
    now = utcnow_naive()
    notifications = [
        Notification(
            user_id=uid,
            type=type,
            title=title,
            body=body,
            link=link,
            created_at=now,
        )
        for uid in user_ids
    ]
    db.add_all(notifications)
    await db.flush()
    return notifications


async def get_unread_count(db: AsyncSession, user_id: UUID) -> int:
    result = await db.execute(
        select(func.count(Notification.id))
        .where(Notification.user_id == user_id)
        .where(Notification.read_at.is_(None))
    )
    return result.scalar() or 0


async def get_user_notifications(
    db: AsyncSession,
    user_id: UUID,
    limit: int = 20,
    offset: int = 0,
) -> list[Notification]:
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


async def mark_as_read(db: AsyncSession, notification_id: UUID, user_id: UUID) -> bool:
    result = await db.execute(
        update(Notification)
        .where(Notification.id == notification_id)
        .where(Notification.user_id == user_id)
        .where(Notification.read_at.is_(None))
        .values(read_at=utcnow_naive())
    )
    return result.rowcount > 0


async def mark_all_as_read(db: AsyncSession, user_id: UUID) -> int:
    result = await db.execute(
        update(Notification)
        .where(Notification.user_id == user_id)
        .where(Notification.read_at.is_(None))
        .values(read_at=utcnow_naive())
    )
    return result.rowcount
