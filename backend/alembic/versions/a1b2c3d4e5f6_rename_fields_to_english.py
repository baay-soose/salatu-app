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
    # users
    with op.batch_alter_table("users") as batch_op:
        batch_op.alter_column("nom_complet", new_column_name="full_name")
        batch_op.alter_column("mot_de_passe_hash", new_column_name="password_hash")

    # communities — recreate full table so column rename + index rename work cleanly in SQLite
    # Step 1: drop the old unique index before recreating the table
    op.drop_index("ix_communities_code_invitation", table_name="communities")

    # Step 2: rename columns via batch (recreate="always" rebuilds the table from scratch)
    with op.batch_alter_table("communities", recreate="always") as batch_op:
        batch_op.alter_column("nom", new_column_name="name")
        batch_op.alter_column("code_invitation", new_column_name="invitation_code")

    # Step 3: recreate the index under the new column name
    op.create_index("ix_communities_invitation_code", "communities", ["invitation_code"], unique=True)

    # prayer_sessions — rename columns + update enum value archivee → archived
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


def downgrade() -> None:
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
