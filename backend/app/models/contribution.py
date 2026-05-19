from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import ForeignKey, Index, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Contribution(Base):
    __tablename__ = "contributions"
    __table_args__ = (
        UniqueConstraint("session_id", "user_id", name="uq_contribution_session_user"),
        Index("ix_contributions_session_id", "session_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("prayer_sessions.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    reserved_count: Mapped[int] = mapped_column(default=0, nullable=False)
    completed_count: Mapped[int] = mapped_column(default=0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())
    left_at: Mapped[datetime | None] = mapped_column(nullable=True, default=None)

    session: Mapped[PrayerSession] = relationship("PrayerSession", back_populates="contributions")
    user: Mapped[User] = relationship("User", back_populates="contributions")
