import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.community import CommunityMember, MemberRole


async def require_membership(
    community_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
    *,
    require_admin: bool = False,
) -> CommunityMember:
    result = await db.execute(
        select(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user_id,
        )
    )
    membership = result.scalar_one_or_none()
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Communauté introuvable ou accès refusé",
        )
    if require_admin and membership.role != MemberRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Action réservée aux admins",
        )
    return membership
