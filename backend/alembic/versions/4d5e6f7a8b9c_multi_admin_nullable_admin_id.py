"""multi_admin: make communities.admin_id nullable with SET NULL

Revision ID: 4d5e6f7a8b9c
Revises: 3a4b5c6d7e8f
Create Date: 2026-05-18 00:00:00.000000

Safety fix: if the creator of a community deletes their account, the community
should stay intact (admin_id → NULL) rather than failing with FK error.
Admin permissions are fully tracked in CommunityMember.role, so admin_id is
purely historical (who created the community).
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '4d5e6f7a8b9c'
down_revision: Union[str, None] = '3a4b5c6d7e8f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        with op.batch_alter_table("communities") as batch_op:
            batch_op.alter_column("admin_id", existing_type=sa.Uuid(), nullable=True)
    else:
        op.execute(
            "ALTER TABLE communities DROP CONSTRAINT IF EXISTS communities_admin_id_fkey"
        )
        op.alter_column("communities", "admin_id", existing_type=sa.Uuid(), nullable=True)
        op.create_foreign_key(
            "communities_admin_id_fkey",
            "communities", "users",
            ["admin_id"], ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        with op.batch_alter_table("communities") as batch_op:
            batch_op.alter_column("admin_id", existing_type=sa.Uuid(), nullable=False)
    else:
        op.execute(
            "ALTER TABLE communities DROP CONSTRAINT IF EXISTS communities_admin_id_fkey"
        )
        op.alter_column("communities", "admin_id", existing_type=sa.Uuid(), nullable=False)
        op.create_foreign_key(
            "communities_admin_id_fkey",
            "communities", "users",
            ["admin_id"], ["id"],
        )
