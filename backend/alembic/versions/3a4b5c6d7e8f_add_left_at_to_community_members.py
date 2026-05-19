"""add_left_at_to_community_members

Revision ID: 3a4b5c6d7e8f
Revises: e7f8a9b0c1d2
Create Date: 2026-05-18 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '3a4b5c6d7e8f'
down_revision: Union[str, None] = 'e7f8a9b0c1d2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "community_members",
        sa.Column("left_at", sa.DateTime(), nullable=True),
    )
    op.create_index(
        "ix_community_members_left_at",
        "community_members",
        ["left_at"],
    )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "sqlite":
        with op.batch_alter_table("community_members") as batch_op:
            batch_op.drop_column("left_at")
    else:
        op.drop_index("ix_community_members_left_at", table_name="community_members")
        op.drop_column("community_members", "left_at")
