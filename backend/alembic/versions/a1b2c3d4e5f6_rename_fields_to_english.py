"""rename fields to english

Revision ID: a1b2c3d4e5f6
Revises: eadf32bce74c
Create Date: 2026-05-13 00:00:00.000000
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, None] = "eadf32bce74c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Renomme les champs français en anglais.
    
    SQLite ne supporte pas ALTER COLUMN, il faut utiliser batch_alter_table.
    PostgreSQL supporte ALTER COLUMN directement, plus rapide et sans souci de FK.
    """
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        _upgrade_sqlite()
    else:
        _upgrade_postgresql()


def _upgrade_sqlite() -> None:
    """Version SQLite : utilise batch_alter_table pour recréer les tables."""
    # users
    with op.batch_alter_table("users") as batch_op:
        batch_op.alter_column("nom_complet", new_column_name="full_name")
        batch_op.alter_column("mot_de_passe_hash", new_column_name="password_hash")

    # communities — drop old index avant recreate
    op.drop_index("ix_communities_code_invitation", table_name="communities")

    with op.batch_alter_table("communities", recreate="always") as batch_op:
        batch_op.alter_column("nom", new_column_name="name")
        batch_op.alter_column("code_invitation", new_column_name="invitation_code")

    op.create_index("ix_communities_invitation_code", "communities", ["invitation_code"], unique=True)

    # prayer_sessions
    with op.batch_alter_table("prayer_sessions", recreate="always") as batch_op:
        batch_op.alter_column("titre", new_column_name="title")
        batch_op.alter_column("type_priere", new_column_name="prayer_type")
        batch_op.alter_column("objectif_total", new_column_name="target_count")
        batch_op.alter_column(
            "status",
            existing_type=sa.Enum("active", "complete", "archivee", name="sessionstatus"),
            type_=sa.Enum("active", "complete", "archived", name="sessionstatus"),
            nullable=False,
        )

    # contributions
    with op.batch_alter_table("contributions") as batch_op:
        batch_op.alter_column("montant_reserve", new_column_name="reserved_count")
        batch_op.alter_column("montant_complete", new_column_name="completed_count")


def _upgrade_postgresql() -> None:
    """Version PostgreSQL : ALTER COLUMN direct, pas de batch."""
    # users
    op.alter_column("users", "nom_complet", new_column_name="full_name")
    op.alter_column("users", "mot_de_passe_hash", new_column_name="password_hash")

    # communities — rename column + rename index
    op.alter_column("communities", "nom", new_column_name="name")
    op.alter_column("communities", "code_invitation", new_column_name="invitation_code")
    op.execute("ALTER INDEX ix_communities_code_invitation RENAME TO ix_communities_invitation_code")

    # prayer_sessions
    op.alter_column("prayer_sessions", "titre", new_column_name="title")
    op.alter_column("prayer_sessions", "type_priere", new_column_name="prayer_type")
    op.alter_column("prayer_sessions", "objectif_total", new_column_name="target_count")
    
    # Pour l'enum sessionstatus, PostgreSQL nécessite une approche spéciale :
    # renommer la valeur 'archivee' en 'archived'
    op.execute("ALTER TYPE sessionstatus RENAME VALUE 'archivee' TO 'archived'")

    # contributions
    op.alter_column("contributions", "montant_reserve", new_column_name="reserved_count")
    op.alter_column("contributions", "montant_complete", new_column_name="completed_count")


def downgrade() -> None:
    """Inverse de l'upgrade : revient aux noms français."""
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        _downgrade_sqlite()
    else:
        _downgrade_postgresql()


def _downgrade_sqlite() -> None:
    with op.batch_alter_table("contributions") as batch_op:
        batch_op.alter_column("reserved_count", new_column_name="montant_reserve")
        batch_op.alter_column("completed_count", new_column_name="montant_complete")

    with op.batch_alter_table("prayer_sessions", recreate="always") as batch_op:
        batch_op.alter_column("title", new_column_name="titre")
        batch_op.alter_column("prayer_type", new_column_name="type_priere")
        batch_op.alter_column("target_count", new_column_name="objectif_total")
        batch_op.alter_column(
            "status",
            existing_type=sa.Enum("active", "complete", "archived", name="sessionstatus"),
            type_=sa.Enum("active", "complete", "archivee", name="sessionstatus"),
            nullable=False,
        )

    op.drop_index("ix_communities_invitation_code", table_name="communities")

    with op.batch_alter_table("communities", recreate="always") as batch_op:
        batch_op.alter_column("invitation_code", new_column_name="code_invitation")
        batch_op.alter_column("name", new_column_name="nom")

    op.create_index("ix_communities_code_invitation", "communities", ["code_invitation"], unique=True)

    with op.batch_alter_table("users") as batch_op:
        batch_op.alter_column("full_name", new_column_name="nom_complet")
        batch_op.alter_column("password_hash", new_column_name="mot_de_passe_hash")


def _downgrade_postgresql() -> None:
    op.alter_column("contributions", "reserved_count", new_column_name="montant_reserve")
    op.alter_column("contributions", "completed_count", new_column_name="montant_complete")

    op.alter_column("prayer_sessions", "title", new_column_name="titre")
    op.alter_column("prayer_sessions", "prayer_type", new_column_name="type_priere")
    op.alter_column("prayer_sessions", "target_count", new_column_name="objectif_total")
    op.execute("ALTER TYPE sessionstatus RENAME VALUE 'archived' TO 'archivee'")

    op.execute("ALTER INDEX ix_communities_invitation_code RENAME TO ix_communities_code_invitation")
    op.alter_column("communities", "invitation_code", new_column_name="code_invitation")
    op.alter_column("communities", "name", new_column_name="nom")

    op.alter_column("users", "full_name", new_column_name="nom_complet")
    op.alter_column("users", "password_hash", new_column_name="mot_de_passe_hash")