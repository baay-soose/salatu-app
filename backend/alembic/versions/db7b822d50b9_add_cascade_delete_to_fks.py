"""add ON DELETE CASCADE to community_members FK constraints

Revision ID: db7b822d50b9
Revises: a1b2c3d4e5f6
Create Date: 2026-05-13 20:04:19.322922
"""
from typing import Sequence, Union

from alembic import op


revision: str = 'db7b822d50b9'
down_revision: Union[str, None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Ajoute ON DELETE CASCADE sur les FK de community_members.
    
    SQLite : recrée la table entière (pas d'ALTER CONSTRAINT).
    PostgreSQL : ALTER TABLE direct pour drop/recreate les FK.
    """
    bind = op.get_bind()
    dialect = bind.dialect.name
    
    if dialect == "sqlite":
        _upgrade_sqlite()
    else:
        _upgrade_postgresql()


def _upgrade_sqlite() -> None:
    """Version SQLite : recréer la table."""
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
    op.execute("""
        INSERT INTO community_members_new (user_id, community_id, role, joined_at)
        SELECT user_id, community_id, role, joined_at
        FROM community_members
    """)
    op.execute("DROP TABLE community_members")
    op.execute("ALTER TABLE community_members_new RENAME TO community_members")


def _upgrade_postgresql() -> None:
    """Version PostgreSQL : drop puis recreate les FK avec ON DELETE CASCADE.
    
    Note : les noms de FK auto-générés par Postgres suivent le pattern
    {table}_{column}_fkey. On les drop par leur nom standard.
    """
    # Drop les anciennes FK (sans cascade)
    op.execute("ALTER TABLE community_members DROP CONSTRAINT IF EXISTS community_members_community_id_fkey")
    op.execute("ALTER TABLE community_members DROP CONSTRAINT IF EXISTS community_members_user_id_fkey")
    
    # Recréer avec ON DELETE CASCADE
    op.execute("""
        ALTER TABLE community_members 
        ADD CONSTRAINT community_members_community_id_fkey 
        FOREIGN KEY (community_id) REFERENCES communities(id) ON DELETE CASCADE
    """)
    op.execute("""
        ALTER TABLE community_members 
        ADD CONSTRAINT community_members_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    """)


def downgrade() -> None:
    """Inverse : retire ON DELETE CASCADE."""
    bind = op.get_bind()
    dialect = bind.dialect.name
    
    if dialect == "sqlite":
        _downgrade_sqlite()
    else:
        _downgrade_postgresql()


def _downgrade_sqlite() -> None:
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


def _downgrade_postgresql() -> None:
    op.execute("ALTER TABLE community_members DROP CONSTRAINT IF EXISTS community_members_community_id_fkey")
    op.execute("ALTER TABLE community_members DROP CONSTRAINT IF EXISTS community_members_user_id_fkey")
    
    op.execute("""
        ALTER TABLE community_members 
        ADD CONSTRAINT community_members_community_id_fkey 
        FOREIGN KEY (community_id) REFERENCES communities(id)
    """)
    op.execute("""
        ALTER TABLE community_members 
        ADD CONSTRAINT community_members_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES users(id)
    """)