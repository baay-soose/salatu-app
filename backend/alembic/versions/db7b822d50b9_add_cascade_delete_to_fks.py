"""add ON DELETE CASCADE to community_members FK constraints

Les FK de community_members étaient créées sans ON DELETE CASCADE dans la migration
initiale. Les modèles SQLAlchemy avaient déjà ondelete="CASCADE" mais la DB était
en retard, provoquant un IntegrityError à la suppression d'une communauté.

SQLite ne supporte pas ALTER TABLE DROP/ADD CONSTRAINT, donc on recrée la table
entièrement (CREATE new → INSERT SELECT → DROP old → RENAME new).

Revision ID: db7b822d50b9
Revises: a1b2c3d4e5f6
Create Date: 2026-05-13 20:04:19.322922

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'db7b822d50b9'
down_revision: Union[str, None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Crée la table avec les bonnes FK CASCADE
    op.execute("""
        CREATE TABLE community_members_new (
            user_id CHAR(32) NOT NULL,
            community_id CHAR(32) NOT NULL,
            role VARCHAR(6) NOT NULL,
            joined_at DATETIME DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
            PRIMARY KEY (user_id, community_id),
            FOREIGN KEY (community_id) REFERENCES communities (id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    """)
    # 2. Copie toutes les données
    op.execute("""
        INSERT INTO community_members_new (user_id, community_id, role, joined_at)
        SELECT user_id, community_id, role, joined_at
        FROM community_members
    """)
    # 3. Supprime l'ancienne table (la table enfant, pas de FK entrante à bloquer)
    op.execute("DROP TABLE community_members")
    # 4. Renomme
    op.execute("ALTER TABLE community_members_new RENAME TO community_members")


def downgrade() -> None:
    # Restaure les FK sans CASCADE (état initial)
    op.execute("""
        CREATE TABLE community_members_old (
            user_id CHAR(32) NOT NULL,
            community_id CHAR(32) NOT NULL,
            role VARCHAR(6) NOT NULL,
            joined_at DATETIME DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
            PRIMARY KEY (user_id, community_id),
            FOREIGN KEY (community_id) REFERENCES communities (id),
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)
    op.execute("""
        INSERT INTO community_members_old (user_id, community_id, role, joined_at)
        SELECT user_id, community_id, role, joined_at
        FROM community_members
    """)
    op.execute("DROP TABLE community_members")
    op.execute("ALTER TABLE community_members_old RENAME TO community_members")
