from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import Boolean, String, false, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    email_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=false())
    email_verified_at: Mapped[datetime | None] = mapped_column(nullable=True)
    password_changed_at: Mapped[datetime | None] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())

    communities_admin: Mapped[list[Community]] = relationship(
        "Community",
        back_populates="admin",
        foreign_keys="[Community.admin_id]",
    )
    memberships: Mapped[list[CommunityMember]] = relationship(
        "CommunityMember",
        back_populates="user",
        passive_deletes=True,
    )
    sessions_created: Mapped[list[PrayerSession]] = relationship(
        "PrayerSession",
        back_populates="creator",
        foreign_keys="[PrayerSession.created_by]",
    )
    contributions: Mapped[list[Contribution]] = relationship(
        "Contribution",
        back_populates="user",
        passive_deletes=True,
    )
    notifications: Mapped[list[Notification]] = relationship(
        "Notification",
        back_populates="user",
        passive_deletes=True,
    )
