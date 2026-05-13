"""add prayer sessions and contributions with cascade

Revision ID: eadf32bce74c
Revises: 8fcfc40bf415
Create Date: 2026-05-12 20:14:34.664173

Note : La mise à jour des FK de community_members (ajout de ondelete=CASCADE)
n'est pas incluse ici pour SQLite (contraintes anonymes incompatibles avec
batch mode). Elle sera appliquée automatiquement sur PostgreSQL via une
migration dédiée lors du passage en production.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "eadf32bce74c"
down_revision: Union[str, None] = "8fcfc40bf415"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "prayer_sessions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("community_id", sa.Uuid(), nullable=False),
        sa.Column("titre", sa.String(length=255), nullable=False),
        sa.Column("type_priere", sa.String(length=255), nullable=False),
        sa.Column("objectif_total", sa.Integer(), nullable=False),
        sa.Column("deadline", sa.DateTime(), nullable=True),
        sa.Column(
            "status",
            sa.Enum("active", "complete", "archivee", name="sessionstatus"),
            nullable=False,
        ),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["community_id"], ["communities.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("prayer_sessions") as batch_op:
        batch_op.create_index("ix_prayer_sessions_community_id", ["community_id"])
        batch_op.create_index("ix_prayer_sessions_status", ["status"])

    op.create_table(
        "contributions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("montant_reserve", sa.Integer(), nullable=False),
        sa.Column("montant_complete", sa.Integer(), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["session_id"], ["prayer_sessions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("session_id", "user_id", name="uq_contribution_session_user"),
    )
    with op.batch_alter_table("contributions") as batch_op:
        batch_op.create_index("ix_contributions_session_id", ["session_id"])


def downgrade() -> None:
    with op.batch_alter_table("contributions") as batch_op:
        batch_op.drop_index("ix_contributions_session_id")
    op.drop_table("contributions")

    with op.batch_alter_table("prayer_sessions") as batch_op:
        batch_op.drop_index("ix_prayer_sessions_status")
        batch_op.drop_index("ix_prayer_sessions_community_id")
    op.drop_table("prayer_sessions")
