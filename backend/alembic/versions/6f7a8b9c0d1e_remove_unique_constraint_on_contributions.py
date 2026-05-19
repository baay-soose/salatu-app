"""remove unique constraint on contributions to allow multiple per user

Revision ID: 6f7a8b9c0d1e
Revises: 5e6f7a8b9c0d
Create Date: 2026-05-19
"""
from typing import Sequence, Union

from alembic import op

revision: str = "6f7a8b9c0d1e"
down_revision: Union[str, None] = "5e6f7a8b9c0d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    is_sqlite = bind.dialect.name == "sqlite"

    if is_sqlite:
        with op.batch_alter_table("contributions", recreate="always") as batch_op:
            batch_op.drop_constraint("uq_contribution_session_user", type_="unique")
    else:
        op.drop_constraint("uq_contribution_session_user", "contributions", type_="unique")

    op.create_index(
        "ix_contributions_session_user_left",
        "contributions",
        ["session_id", "user_id", "left_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_contributions_session_user_left", table_name="contributions")

    bind = op.get_bind()
    is_sqlite = bind.dialect.name == "sqlite"

    if is_sqlite:
        with op.batch_alter_table("contributions") as batch_op:
            batch_op.create_unique_constraint(
                "uq_contribution_session_user",
                ["session_id", "user_id"],
            )
    else:
        op.create_unique_constraint(
            "uq_contribution_session_user",
            "contributions",
            ["session_id", "user_id"],
        )
