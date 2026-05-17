"""add_email_verification

Revision ID: d6641e338f57
Revises: f1a2b3c4d5e6
Create Date: 2026-05-16 21:39:23.005107
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd6641e338f57'
down_revision: Union[str, None] = 'f1a2b3c4d5e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Créer la table email_verification_tokens
    op.create_table(
        'email_verification_tokens',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('token', sa.String(length=64), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
        sa.Column('used', sa.Boolean(), nullable=False, server_default=sa.false()),  # ← sa.false() au lieu de '0'
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_email_verification_tokens_token', 'email_verification_tokens', ['token'], unique=True)
    op.create_index('ix_email_verification_tokens_user_id', 'email_verification_tokens', ['user_id'], unique=False)

    # Note : la contrainte unique sur juz_assignments est déjà créée dans f1a2b3c4d5e6
    # On skip ce bloc qui faisait doublon

    # Convertir session_type de VARCHAR à ENUM (Postgres-friendly)
    bind = op.get_bind()
    dialect = bind.dialect.name
    
    if dialect == "postgresql":
        # Postgres : créer le type enum d'abord, puis convertir
        op.execute("CREATE TYPE sessiontype AS ENUM ('quran', 'druss', 'wird')")
        op.execute(
            "ALTER TABLE prayer_sessions ALTER COLUMN session_type "
            "TYPE sessiontype USING session_type::sessiontype"
        )
        op.execute("ALTER TABLE prayer_sessions ALTER COLUMN session_type SET NOT NULL")
    else:
        # SQLite : utiliser batch_alter_table
        with op.batch_alter_table('prayer_sessions', schema=None) as batch_op:
            batch_op.alter_column(
                'session_type',
                existing_type=sa.VARCHAR(length=10),
                type_=sa.Enum('quran', 'druss', 'wird', name='sessiontype'),
                nullable=False
            )

    # Ajouter les colonnes email_verified et email_verified_at à users
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('email_verified', sa.Boolean(), nullable=False, server_default=sa.false()))
        batch_op.add_column(sa.Column('email_verified_at', sa.DateTime(), nullable=True))

    # Marquer les comptes existants comme vérifiés (avant le système de vérification)
    # Utiliser TRUE pour Postgres, 1 pour SQLite
    if dialect == "postgresql":
        op.execute("UPDATE users SET email_verified = TRUE")
    else:
        op.execute("UPDATE users SET email_verified = 1")


def downgrade() -> None:
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('email_verified_at')
        batch_op.drop_column('email_verified')

    bind = op.get_bind()
    dialect = bind.dialect.name
    
    if dialect == "postgresql":
        op.execute(
            "ALTER TABLE prayer_sessions ALTER COLUMN session_type "
            "TYPE VARCHAR(10) USING session_type::VARCHAR"
        )
        op.execute("ALTER TABLE prayer_sessions ALTER COLUMN session_type DROP NOT NULL")
        op.execute("DROP TYPE IF EXISTS sessiontype")
    else:
        with op.batch_alter_table('prayer_sessions', schema=None) as batch_op:
            batch_op.alter_column(
                'session_type',
                existing_type=sa.Enum('quran', 'druss', 'wird', name='sessiontype'),
                type_=sa.VARCHAR(length=10),
                nullable=True
            )

    op.drop_index('ix_email_verification_tokens_user_id', table_name='email_verification_tokens')
    op.drop_index('ix_email_verification_tokens_token', table_name='email_verification_tokens')
    op.drop_table('email_verification_tokens')