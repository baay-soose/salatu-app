from __future__ import annotations

import secrets
import uuid
from datetime import datetime, timedelta

from sqlalchemy import ForeignKey, String, false, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.datetime_utils import utcnow_naive
from app.db.session import Base

TOKEN_TTL_HOURS = 24


class EmailVerificationToken(Base):
    __tablename__ = "email_verification_tokens"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token: Mapped[str] = mapped_column(
        String(64), unique=True, index=True, nullable=False, default=secrets.token_urlsafe
    )
    expires_at: Mapped[datetime] = mapped_column(nullable=False)
    used: Mapped[bool] = mapped_column(nullable=False, server_default=false())
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    user: Mapped[User] = relationship("User")

    @classmethod
    def create_for_user(cls, user_id: uuid.UUID) -> "EmailVerificationToken":
        return cls(
            user_id=user_id,
            token=secrets.token_urlsafe(32),
            expires_at=utcnow_naive() + timedelta(hours=TOKEN_TTL_HOURS),
        )

    @property
    def is_valid(self) -> bool:
        return not self.used and utcnow_naive() < self.expires_at
