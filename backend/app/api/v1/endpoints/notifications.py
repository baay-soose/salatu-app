import uuid

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import func, select

from app.core.deps import CurrentUser, DBSession
from app.models.notification import Notification
from app.schemas.notification import (
    MarkAllReadResponse,
    NotificationListResponse,
    NotificationRead,
    UnreadCountResponse,
)
from app.services import notification_service

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/me", response_model=NotificationListResponse)
async def get_my_notifications(
    db: DBSession,
    current_user: CurrentUser,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    notifications = await notification_service.get_user_notifications(
        db, current_user.id, limit=limit, offset=offset
    )
    total = await db.scalar(
        select(func.count(Notification.id)).where(Notification.user_id == current_user.id)
    ) or 0
    unread_count = await notification_service.get_unread_count(db, current_user.id)
    return NotificationListResponse(
        notifications=[NotificationRead.model_validate(n) for n in notifications],
        total=total,
        unread_count=unread_count,
    )


@router.get("/me/unread-count", response_model=UnreadCountResponse)
async def get_my_unread_count(db: DBSession, current_user: CurrentUser):
    count = await notification_service.get_unread_count(db, current_user.id)
    return UnreadCountResponse(unread_count=count)


@router.post("/{notification_id}/read")
async def mark_notification_as_read(
    notification_id: uuid.UUID,
    db: DBSession,
    current_user: CurrentUser,
):
    success = await notification_service.mark_as_read(db, notification_id, current_user.id)
    if not success:
        raise HTTPException(404, "Notification introuvable ou déjà lue")
    await db.commit()
    return {"message": "Notification marquée comme lue"}


@router.post("/mark-all-read", response_model=MarkAllReadResponse)
async def mark_all_notifications_as_read(db: DBSession, current_user: CurrentUser):
    count = await notification_service.mark_all_as_read(db, current_user.id)
    await db.commit()
    return MarkAllReadResponse(marked_count=count)
