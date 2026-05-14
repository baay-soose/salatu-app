from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import Enum as SAEnum, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class SessionStatus(str, enum.Enum):
    active = "active"
    complete = "complete"
    archived = "archived"


class SessionType(str, enum.Enum):
    QURAN = "quran"
    DRUSS = "druss"
    WIRD = "wird"


class PrayerSession(Base):
    __tablename__ = "prayer_sessions"
    __table_args__ = (
        Index("ix_prayer_sessions_community_id", "community_id"),
        Index("ix_prayer_sessions_status", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    community_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("communities.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)

    session_type: Mapped[SessionType] = mapped_column(
        SAEnum(SessionType, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
        default=SessionType.WIRD,
    )

    # Pour DRUSS/WIRD : nom du khassida ou texte du dhikr
    content_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Pour DRUSS/WIRD : objectif total cumulé
    target_count: Mapped[int | None] = mapped_column(nullable=True)
    # Pour QURAN : nombre de khatm à compléter
    khatm_repetitions: Mapped[int | None] = mapped_column(nullable=True)

    deadline: Mapped[datetime | None] = mapped_column(nullable=True)
    status: Mapped[SessionStatus] = mapped_column(
        SAEnum(SessionStatus, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
        default=SessionStatus.active,
    )
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    community: Mapped[Community] = relationship("Community", back_populates="sessions")
    creator: Mapped[User | None] = relationship(
        "User",
        back_populates="sessions_created",
        foreign_keys=[created_by],
    )
    contributions: Mapped[list[Contribution]] = relationship(
        "Contribution",
        back_populates="session",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    juz_assignments: Mapped[list[JuzAssignment]] = relationship(
        "JuzAssignment",
        back_populates="session",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
