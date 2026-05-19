"""add left_at to contributions and juz_assignments

Revision ID: 5e6f7a8b9c0d
Revises: 4d5e6f7a8b9c
Create Date: 2026-05-19
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "5e6f7a8b9c0d"
down_revision: Union[str, None] = "4d5e6f7a8b9c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    is_sqlite = bind.dialect.name == "sqlite"

    if is_sqlite:
        with op.batch_alter_table("contributions") as batch_op:
            batch_op.add_column(sa.Column("left_at", sa.DateTime(), nullable=True))
    else:
        op.add_column("contributions", sa.Column("left_at", sa.DateTime(), nullable=True))

    op.create_index("ix_contributions_left_at", "contributions", ["left_at"])

    if is_sqlite:
        with op.batch_alter_table("juz_assignments") as batch_op:
            batch_op.add_column(sa.Column("left_at", sa.DateTime(), nullable=True))
    else:
        op.add_column("juz_assignments", sa.Column("left_at", sa.DateTime(), nullable=True))

    op.create_index("ix_juz_assignments_left_at", "juz_assignments", ["left_at"])


def downgrade() -> None:
    op.drop_index("ix_juz_assignments_left_at", table_name="juz_assignments")
    op.drop_index("ix_contributions_left_at", table_name="contributions")

    bind = op.get_bind()
    is_sqlite = bind.dialect.name == "sqlite"

    if is_sqlite:
        with op.batch_alter_table("juz_assignments") as batch_op:
            batch_op.drop_column("left_at")
        with op.batch_alter_table("contributions") as batch_op:
            batch_op.drop_column("left_at")
    else:
        op.drop_column("juz_assignments", "left_at")
        op.drop_column("contributions", "left_at")
