from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import Enum as SAEnum, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.datetime_utils import utcnow_naive

from app.db.session import Base


class MemberRole(str, enum.Enum):
    admin = "admin"
    membre = "membre"


class Community(Base):
    __tablename__ = "communities"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    admin_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    invitation_code: Mapped[str] = mapped_column(String(8), unique=True, index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    admin: Mapped[User | None] = relationship(
        "User",
        back_populates="communities_admin",
        foreign_keys=[admin_id],
    )
    members: Mapped[list[CommunityMember]] = relationship(
        "CommunityMember",
        back_populates="community",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    sessions: Mapped[list[PrayerSession]] = relationship(
        "PrayerSession",
        back_populates="community",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class CommunityMember(Base):
    __tablename__ = "community_members"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    community_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("communities.id", ondelete="CASCADE"), primary_key=True
    )
    role: Mapped[MemberRole] = mapped_column(
        SAEnum(MemberRole, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
        default=MemberRole.membre,
    )
    joined_at: Mapped[datetime] = mapped_column(server_default=func.now())
    left_at: Mapped[datetime | None] = mapped_column(nullable=True, index=True)

    user: Mapped[User] = relationship("User", back_populates="memberships")
    community: Mapped[Community] = relationship("Community", back_populates="members")
