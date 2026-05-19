import pytest

from tests.helpers import (
    auth,
    create_community,
    create_quran_session,
    create_session,
    join_community,
    register_and_login,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def leave(client, token, community_id):
    return await client.post(f"/api/v1/communities/{community_id}/leave", headers=auth(token))


async def leave_impact(client, token, community_id):
    return await client.get(f"/api/v1/communities/{community_id}/leave-impact", headers=auth(token))


async def promote(client, token, community_id, user_id):
    return await client.post(
        f"/api/v1/communities/{community_id}/members/{user_id}/promote",
        headers=auth(token),
    )


async def demote(client, token, community_id, user_id):
    return await client.post(
        f"/api/v1/communities/{community_id}/members/{user_id}/demote",
        headers=auth(token),
    )


# ---------------------------------------------------------------------------
# Départ — cas nominaux
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_member_can_leave_clean(client, db):
    """Un membre sans réservation active peut quitter."""
    tok_admin = await register_and_login(client, "lc_a1@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m1@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    resp = await leave(client, tok_member, comm["id"])
    assert resp.status_code == 200
    data = resp.json()
    assert data["can_leave"] is True
    assert data["blocking_reason"] is None
    assert data["active_reservations"] == []
    assert data["is_last_member"] is False


@pytest.mark.asyncio
async def test_leave_removes_from_community_list(client, db):
    """Après le départ, la communauté disparaît de la liste du partant."""
    tok_admin = await register_and_login(client, "lc_a2@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m2@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    resp = await leave(client, tok_member, comm["id"])
    assert resp.status_code == 200

    resp = await client.get("/api/v1/communities", headers=auth(tok_member))
    ids = [c["id"] for c in resp.json()]
    assert comm["id"] not in ids


@pytest.mark.asyncio
async def test_leave_community_stays_for_others(client, db):
    """Non-régression : après le départ de l'admin créateur, les autres membres voient toujours la communauté et ses sessions."""
    tok_admin = await register_and_login(client, "lc_a2b@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m2b@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    # Promouvoir le membre en admin pour que l'admin puisse partir
    me_resp = await client.get("/api/v1/auth/me", headers=auth(tok_member))
    member_id = me_resp.json()["id"]
    resp = await promote(client, tok_admin, comm["id"], member_id)
    assert resp.status_code == 200

    # Créer une session (sans réservation pour ne pas bloquer le départ)
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)

    # L'admin quitte
    resp = await leave(client, tok_admin, comm["id"])
    assert resp.status_code == 200

    # Le membre restant voit toujours la communauté
    resp = await client.get("/api/v1/communities", headers=auth(tok_member))
    ids = [c["id"] for c in resp.json()]
    assert comm["id"] in ids

    # La session est toujours accessible
    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_member))
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_sole_admin_last_member_can_leave(client, db):
    """Seul admin + seul membre → départ autorisé (communauté devient inactive)."""
    tok = await register_and_login(client, "lc_a3@t.com", db=db)
    comm = await create_community(client, tok)

    resp = await leave(client, tok, comm["id"])
    assert resp.status_code == 200
    data = resp.json()
    assert data["can_leave"] is True
    assert data["is_last_member"] is True
    assert data["community_becomes_inactive"] is True


@pytest.mark.asyncio
async def test_last_admin_with_members_cannot_leave(client, db):
    """Seul admin avec d'autres membres actifs → départ bloqué (must promote)."""
    tok_admin = await register_and_login(client, "lc_a4@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m4@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    resp = await leave(client, tok_admin, comm["id"])
    assert resp.status_code == 400
    data = resp.json()["detail"]
    assert data["can_leave"] is False
    assert data["blocking_reason"] == "admin"
    assert data["is_last_admin"] is True
    assert data["is_last_member"] is False
    assert len(data["promotable_members"]) == 1


@pytest.mark.asyncio
async def test_co_admin_can_leave(client, db):
    """Un admin peut quitter s'il existe un autre admin."""
    import uuid
    from sqlalchemy import update
    from app.models.community import CommunityMember, MemberRole

    tok_admin = await register_and_login(client, "lc_a5@t.com", db=db)
    tok_admin2 = await register_and_login(client, "lc_a5b@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_admin2, comm["invitation_code"])

    me_resp = await client.get("/api/v1/auth/me", headers=auth(tok_admin2))
    user2_id = uuid.UUID(me_resp.json()["id"])

    await db.execute(
        update(CommunityMember)
        .where(
            CommunityMember.community_id == uuid.UUID(comm["id"]),
            CommunityMember.user_id == user2_id,
        )
        .values(role=MemberRole.admin)
    )
    await db.commit()

    resp = await leave(client, tok_admin, comm["id"])
    assert resp.status_code == 200
    assert resp.json()["can_leave"] is True


@pytest.mark.asyncio
async def test_leave_impact_preview_does_not_leave(client, db):
    """GET /leave-impact retourne les impacts sans effectuer le départ."""
    tok_admin = await register_and_login(client, "lc_a6@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m6@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 5}, headers=auth(tok_member))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 5}, headers=auth(tok_member))

    resp = await leave_impact(client, tok_member, comm["id"])
    assert resp.status_code == 200
    data = resp.json()
    assert data["can_leave"] is True
    assert len(data["session_impacts"]) == 1

    # Communauté toujours accessible
    resp2 = await client.get(f"/api/v1/communities/{comm['id']}", headers=auth(tok_member))
    assert resp2.status_code == 200


# ---------------------------------------------------------------------------
# Départ — réservations bloquantes
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_leave_blocked_by_active_wird(client, db):
    """Membre avec engagements non complétés (wird/druss) → 400."""
    tok_admin = await register_and_login(client, "lc_a7@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m7@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 10}, headers=auth(tok_member))

    resp = await leave(client, tok_member, comm["id"])
    assert resp.status_code == 400
    assert resp.json()["detail"]["blocking_reason"] == "active_reservations"
    assert len(resp.json()["detail"]["active_reservations"]) == 1


@pytest.mark.asyncio
async def test_leave_blocked_by_active_juz(client, db):
    """Membre avec juz réservés non complétés → 400."""
    tok_admin = await register_and_login(client, "lc_a8@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m8@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_quran_session(client, tok_admin, comm["id"])

    detail = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_member))
    first_juz_id = detail.json()["juz_assignments"][0]["id"]
    await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve", json={"juz_ids": [first_juz_id]}, headers=auth(tok_member))

    resp = await leave(client, tok_member, comm["id"])
    assert resp.status_code == 400
    assert resp.json()["detail"]["blocking_reason"] == "active_reservations"


@pytest.mark.asyncio
async def test_leave_allowed_after_completing_juz(client, db):
    """Juz réservés + complétés → départ autorisé."""
    tok_admin = await register_and_login(client, "lc_a9@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m9@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_quran_session(client, tok_admin, comm["id"])

    detail = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_member))
    juz_id = detail.json()["juz_assignments"][0]["id"]
    await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve", json={"juz_ids": [juz_id]}, headers=auth(tok_member))
    await client.post(f"/api/v1/sessions/{sess['id']}/juz/complete", json={"juz_ids": [juz_id]}, headers=auth(tok_member))

    resp = await leave(client, tok_member, comm["id"])
    assert resp.status_code == 200
    assert resp.json()["can_leave"] is True


# ---------------------------------------------------------------------------
# Rejoin
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_rejoin_after_leave(client, db):
    """Après le départ, le membre peut rejoindre à nouveau."""
    tok_admin = await register_and_login(client, "lc_a10@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m10@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    await leave(client, tok_member, comm["id"])

    resp_join = await client.post("/api/v1/communities/join", json={"invitation_code": comm["invitation_code"]}, headers=auth(tok_member))
    assert resp_join.status_code == 200

    resp = await client.get("/api/v1/communities", headers=auth(tok_member))
    ids = [c["id"] for c in resp.json()]
    assert comm["id"] in ids


# ---------------------------------------------------------------------------
# Promote / Demote
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_promote_member_to_admin(client, db):
    """Un admin peut promouvoir un membre en admin."""
    tok_admin = await register_and_login(client, "lc_a11@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m11@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    me_resp = await client.get("/api/v1/auth/me", headers=auth(tok_member))
    member_id = me_resp.json()["id"]

    resp = await promote(client, tok_admin, comm["id"], member_id)
    assert resp.status_code == 200
    assert resp.json()["role"] == "admin"


@pytest.mark.asyncio
async def test_promote_already_admin_fails(client, db):
    """Promouvoir un admin déjà admin → 400."""
    tok_admin = await register_and_login(client, "lc_a12@t.com", db=db)
    tok_admin2 = await register_and_login(client, "lc_a12b@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_admin2, comm["invitation_code"])

    me_resp = await client.get("/api/v1/auth/me", headers=auth(tok_admin2))
    user2_id = me_resp.json()["id"]
    await promote(client, tok_admin, comm["id"], user2_id)

    resp = await promote(client, tok_admin, comm["id"], user2_id)
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_promote_by_non_admin_fails(client, db):
    """Un non-admin ne peut pas promouvoir → 403."""
    tok_admin = await register_and_login(client, "lc_a13@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m13@t.com", db=db)
    tok_member2 = await register_and_login(client, "lc_m13b@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    await join_community(client, tok_member2, comm["invitation_code"])

    me2 = await client.get("/api/v1/auth/me", headers=auth(tok_member2))
    user2_id = me2.json()["id"]

    resp = await promote(client, tok_member, comm["id"], user2_id)
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_demote_admin_to_member(client, db):
    """Un admin peut rétrograder un autre admin en membre."""
    tok_admin = await register_and_login(client, "lc_a14@t.com", db=db)
    tok_admin2 = await register_and_login(client, "lc_a14b@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_admin2, comm["invitation_code"])

    me2 = await client.get("/api/v1/auth/me", headers=auth(tok_admin2))
    user2_id = me2.json()["id"]
    await promote(client, tok_admin, comm["id"], user2_id)

    resp = await demote(client, tok_admin, comm["id"], user2_id)
    assert resp.status_code == 200
    assert resp.json()["role"] == "membre"


@pytest.mark.asyncio
async def test_demote_last_admin_fails(client, db):
    """Rétrograder le dernier admin → 400."""
    tok_admin = await register_and_login(client, "lc_a15@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m15@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    me_admin = await client.get("/api/v1/auth/me", headers=auth(tok_admin))
    admin_id = me_admin.json()["id"]

    resp = await demote(client, tok_admin, comm["id"], admin_id)
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_admin_remove_member_soft_delete(client, db):
    """L'admin peut retirer un membre (soft-delete → plus visible dans la liste)."""
    tok_admin = await register_and_login(client, "lc_a16@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m16@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    me_resp = await client.get("/api/v1/auth/me", headers=auth(tok_member))
    member_id = me_resp.json()["id"]

    resp = await client.delete(f"/api/v1/communities/{comm['id']}/members/{member_id}", headers=auth(tok_admin))
    assert resp.status_code == 204

    resp = await client.get("/api/v1/communities", headers=auth(tok_member))
    ids = [c["id"] for c in resp.json()]
    assert comm["id"] not in ids


@pytest.mark.asyncio
async def test_left_member_cannot_contribute(client, db):
    """Un ancien membre ne peut plus réserver dans une session."""
    tok_admin = await register_and_login(client, "lc_a17@t.com", db=db)
    tok_member = await register_and_login(client, "lc_m17@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)

    await leave(client, tok_member, comm["id"])

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 5}, headers=auth(tok_member))
    assert resp.status_code == 404
