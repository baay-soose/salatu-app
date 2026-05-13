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
    archivee = "archivee"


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
    titre: Mapped[str] = mapped_column(String(255), nullable=False)
    type_priere: Mapped[str] = mapped_column(String(255), nullable=False)
    objectif_total: Mapped[int] = mapped_column(nullable=False)
    deadline: Mapped[datetime | None] = mapped_column(nullable=True)
    status: Mapped[SessionStatus] = mapped_column(
        SAEnum(SessionStatus, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
        default=SessionStatus.active,
    )
    # SET NULL : la session survit si le créateur est supprimé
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
