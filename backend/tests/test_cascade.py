"""
Test de cascade : Community → CommunityMember + PrayerSession → Contribution.
La suppression d'une Community via DELETE /communities/{id} doit tout éliminer.
"""
import uuid

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.models.community import Community, CommunityMember
from app.models.contribution import Contribution
from app.models.prayer_session import PrayerSession
from tests.helpers import auth, create_community, create_session, join_community, register_and_login


@pytest.mark.asyncio
async def test_cascade_delete_community(client, engine, db):
    tok_admin = await register_and_login(client, "cas_admin@t.com", db=db)
    tok_b = await register_and_login(client, "cas_b@t.com", db=db)
    tok_c = await register_and_login(client, "cas_c@t.com", db=db)

    comm = await create_community(client, tok_admin, name="Cascade Community")
    comm_id = comm["id"]

    await join_community(client, tok_b, comm["invitation_code"])
    await join_community(client, tok_c, comm["invitation_code"])

    sess1 = await create_session(client, tok_admin, comm_id, target_count=1000)
    sess2 = await create_session(client, tok_admin, comm_id, target_count=500)

    # Réservations sur les deux sessions
    for tok, count in [(tok_admin, 300), (tok_b, 400), (tok_c, 200)]:
        await client.post(f"/api/v1/sessions/{sess1['id']}/reserve", json={"count": count}, headers=auth(tok))
    await client.post(f"/api/v1/sessions/{sess2['id']}/reserve", json={"count": 200}, headers=auth(tok_b))

    # Vérifie que tout existe avant la suppression
    sf = async_sessionmaker(engine, expire_on_commit=False)
    async with sf() as db:
        assert await db.scalar(select(Community).where(Community.id == uuid.UUID(comm_id))) is not None
        members = (await db.execute(select(CommunityMember).where(CommunityMember.community_id == uuid.UUID(comm_id)))).scalars().all()
        assert len(members) == 3
        sessions = (await db.execute(select(PrayerSession).where(PrayerSession.community_id == uuid.UUID(comm_id)))).scalars().all()
        assert len(sessions) == 2
        contribs = (await db.execute(
            select(Contribution).where(Contribution.session_id.in_([uuid.UUID(sess1["id"]), uuid.UUID(sess2["id"])]))
        )).scalars().all()
        assert len(contribs) == 4

    # Suppression via l'API
    resp = await client.delete(f"/api/v1/communities/{comm_id}", headers=auth(tok_admin))
    assert resp.status_code == 204

    # Vérifie que tout a disparu
    async with sf() as db:
        assert await db.scalar(select(Community).where(Community.id == uuid.UUID(comm_id))) is None

        members = (await db.execute(select(CommunityMember).where(CommunityMember.community_id == uuid.UUID(comm_id)))).scalars().all()
        assert len(members) == 0, f"Des membres subsistent : {len(members)}"

        sessions = (await db.execute(select(PrayerSession).where(PrayerSession.community_id == uuid.UUID(comm_id)))).scalars().all()
        assert len(sessions) == 0, f"Des sessions subsistent : {len(sessions)}"

        sess_ids = [uuid.UUID(sess1["id"]), uuid.UUID(sess2["id"])]
        contribs = (await db.execute(
            select(Contribution).where(Contribution.session_id.in_(sess_ids))
        )).scalars().all()
        assert len(contribs) == 0, f"Des contributions subsistent : {len(contribs)}"

