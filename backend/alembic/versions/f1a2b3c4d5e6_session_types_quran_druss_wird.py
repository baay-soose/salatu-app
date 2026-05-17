"""session types: quran, druss, wird + juz_assignments

Revision ID: f1a2b3c4d5e6
Revises: db7b822d50b9
Create Date: 2026-05-14
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "f1a2b3c4d5e6"
down_revision: Union[str, None] = "db7b822d50b9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Évolue le modèle pour supporter 3 types de sessions (Quran, Druss, Wird).
    
    Compatible SQLite (via batch_alter_table) et PostgreSQL (ALTER TABLE direct).
    """
    bind = op.get_bind()
    is_sqlite = bind.dialect.name == "sqlite"
    
    # Phase 1 : ajouter les nouvelles colonnes nullable
    # batch_alter_table fonctionne en mode no-op sur Postgres (render_as_batch=False)
    with op.batch_alter_table("prayer_sessions", schema=None) as batch_op:
        batch_op.add_column(sa.Column("session_type", sa.String(10), nullable=True))
        batch_op.add_column(sa.Column("content_name", sa.String(255), nullable=True))
        batch_op.add_column(sa.Column("khatm_repetitions", sa.Integer(), nullable=True))
        batch_op.alter_column("target_count", existing_type=sa.Integer(), nullable=True)

    # Phase 2 : migrer les données existantes
    op.execute(
        "UPDATE prayer_sessions SET content_name = prayer_type WHERE content_name IS NULL"
    )
    op.execute(
        "UPDATE prayer_sessions SET session_type = 'wird' WHERE session_type IS NULL"
    )

    # Phase 3 : supprimer prayer_type obsolète
    with op.batch_alter_table("prayer_sessions", schema=None) as batch_op:
        batch_op.drop_column("prayer_type")

    # Phase 4 : créer la table juz_assignments avec op.create_table (cross-DB)
    op.create_table(
        "juz_assignments",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("juz_number", sa.Integer(), nullable=False),
        sa.Column("repetition_index", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=True),
        sa.Column("completed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("reserved_at", sa.DateTime(), nullable=True),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(
            ["session_id"], ["prayer_sessions.id"], 
            ondelete="CASCADE",
            name="fk_juz_assignments_session"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], 
            ondelete="SET NULL",
            name="fk_juz_assignments_user"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "session_id", "juz_number", "repetition_index",
            name="uq_juz_session_number_rep"
        ),
        sa.CheckConstraint(
            "juz_number >= 1 AND juz_number <= 30",
            name="ck_juz_number_range"
        ),
        sa.CheckConstraint(
            "repetition_index >= 1",
            name="ck_repetition_positive"
        ),
    )
    op.create_index(
        "ix_juz_assignments_session_id",
        "juz_assignments",
        ["session_id"]
    )


def downgrade() -> None:
    # Supprimer juz_assignments
    op.drop_index("ix_juz_assignments_session_id", table_name="juz_assignments")
    op.drop_table("juz_assignments")

    # Phase 1 : réajouter prayer_type (nullable) + target_count NOT NULL
    with op.batch_alter_table("prayer_sessions", schema=None) as batch_op:
        batch_op.add_column(sa.Column("prayer_type", sa.String(255), nullable=True))
        batch_op.alter_column(
            "target_count", existing_type=sa.Integer(), nullable=False,
            server_default="0"
        )

    # Phase 2 : remettre les données
    op.execute(
        "UPDATE prayer_sessions SET prayer_type = COALESCE(content_name, 'wird')"
        " WHERE prayer_type IS NULL"
    )
    op.execute(
        "UPDATE prayer_sessions SET target_count = 0 WHERE target_count IS NULL"
    )

    # Phase 3 : supprimer colonnes, rendre prayer_type NOT NULL
    with op.batch_alter_table("prayer_sessions", schema=None) as batch_op:
        batch_op.drop_column("session_type")
        batch_op.drop_column("content_name")
        batch_op.drop_column("khatm_repetitions")
        batch_op.alter_column("prayer_type", existing_type=sa.String(255), nullable=False)
        batch_op.alter_column(
            "target_count", existing_type=sa.Integer(), nullable=False,
            server_default=None
        )