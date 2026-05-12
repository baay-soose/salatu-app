# Importer tous les modèles ici pour que SQLAlchemy les enregistre
# avant que Alembic génère les migrations.
from app.models.community import Community, CommunityMember, MemberRole  # noqa: F401
from app.models.user import User  # noqa: F401
