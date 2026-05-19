from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class JuzAssignment(Base):
    __tablename__ = "juz_assignments"
    __table_args__ = (
        UniqueConstraint(
            "session_id", "juz_number", "repetition_index",
            name="uq_juz_session_number_rep",
        ),
        CheckConstraint("juz_number >= 1 AND juz_number <= 30", name="ck_juz_number_range"),
        CheckConstraint("repetition_index >= 1", name="ck_repetition_positive"),
        Index("ix_juz_assignments_session_id", "session_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("prayer_sessions.id", ondelete="CASCADE"), nullable=False
    )
    juz_number: Mapped[int] = mapped_column(nullable=False)
    repetition_index: Mapped[int] = mapped_column(nullable=False)

    # NULL = libre (non assigné)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    completed: Mapped[bool] = mapped_column(default=False, nullable=False)
    reserved_at: Mapped[datetime | None] = mapped_column(nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(nullable=True)
    left_at: Mapped[datetime | None] = mapped_column(nullable=True, default=None)

    session: Mapped[PrayerSession] = relationship("PrayerSession", back_populates="juz_assignments")
    user: Mapped[User | None] = relationship("User")
