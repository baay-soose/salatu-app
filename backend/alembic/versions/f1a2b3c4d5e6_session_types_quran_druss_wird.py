"""session types: quran, druss, wird + juz_assignments

- Ajoute session_type, content_name, khatm_repetitions à prayer_sessions
- Migre prayer_type -> content_name, session_type=wird pour les lignes existantes
- Rend target_count nullable (les sessions Quran n'en ont pas)
- Supprime prayer_type
- Crée la table juz_assignments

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
    # Phase 1 : ajouter les nouvelles colonnes nullable + rendre target_count nullable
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

    # Phase 3 : supprimer prayer_type devenu obsolète
    with op.batch_alter_table("prayer_sessions", schema=None) as batch_op:
        batch_op.drop_column("prayer_type")

    # Phase 4 : créer la table juz_assignments
    op.execute("""
        CREATE TABLE juz_assignments (
            id CHAR(32) NOT NULL,
            session_id CHAR(32) NOT NULL,
            juz_number INTEGER NOT NULL,
            repetition_index INTEGER NOT NULL,
            user_id CHAR(32),
            completed BOOLEAN NOT NULL DEFAULT 0,
            reserved_at DATETIME,
            completed_at DATETIME,
            PRIMARY KEY (id),
            FOREIGN KEY (session_id) REFERENCES prayer_sessions (id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
            UNIQUE (session_id, juz_number, repetition_index),
            CHECK (juz_number >= 1 AND juz_number <= 30),
            CHECK (repetition_index >= 1)
        )
    """)
    op.execute(
        "CREATE INDEX ix_juz_assignments_session_id ON juz_assignments (session_id)"
    )


def downgrade() -> None:
    # Supprimer juz_assignments
    op.execute("DROP INDEX IF EXISTS ix_juz_assignments_session_id")
    op.execute("DROP TABLE IF EXISTS juz_assignments")

    # Phase 1 : réajouter prayer_type (nullable d'abord) + rendre target_count NOT NULL
    with op.batch_alter_table("prayer_sessions", schema=None) as batch_op:
        batch_op.add_column(sa.Column("prayer_type", sa.String(255), nullable=True))
        batch_op.alter_column("target_count", existing_type=sa.Integer(), nullable=False,
                               server_default="0")

    # Phase 2 : remettre les données dans prayer_type
    op.execute(
        "UPDATE prayer_sessions SET prayer_type = COALESCE(content_name, 'wird')"
        " WHERE prayer_type IS NULL"
    )
    # target_count peut être NULL pour les sessions quran — on met 0
    op.execute(
        "UPDATE prayer_sessions SET target_count = 0 WHERE target_count IS NULL"
    )

    # Phase 3 : supprimer les colonnes ajoutées, rendre prayer_type NOT NULL
    with op.batch_alter_table("prayer_sessions", schema=None) as batch_op:
        batch_op.drop_column("session_type")
        batch_op.drop_column("content_name")
        batch_op.drop_column("khatm_repetitions")
        batch_op.alter_column("prayer_type", existing_type=sa.String(255), nullable=False)
        batch_op.alter_column("target_count", existing_type=sa.Integer(), nullable=False,
                               server_default=None)
