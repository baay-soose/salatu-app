"""Tests for POST /sessions/{id}/leave — leave a session without leaving the community."""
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

async def leave_session(client, token, session_id):
    return await client.post(f"/api/v1/sessions/{session_id}/leave", headers=auth(token))


async def get_session(client, token, session_id):
    return await client.get(f"/api/v1/sessions/{session_id}", headers=auth(token))


# ---------------------------------------------------------------------------
# Druss / Wird
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_druss_leave_sets_left_at_and_preserves_completed(client, db):
    """Quitter une session Druss : left_at rempli, completed_count préservé."""
    tok = await register_and_login(client, "ls_d1@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=100,
                                session_type="druss", content_name="Tuhfatu")

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 50}, headers=auth(tok))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 30}, headers=auth(tok))

    resp = await leave_session(client, tok, sess["id"])
    assert resp.status_code == 200
    data = resp.json()
    assert data["preserved_count"] == 30
    assert data["released_count"] == 20
    assert "complété" in data["preserved_label"].lower() or "lecture" in data["preserved_label"].lower()


@pytest.mark.asyncio
async def test_druss_leave_reduces_pool(client, db):
    """Après le départ, le pool pledgé global se réduit des réservations libérées."""
    tok_admin = await register_and_login(client, "ls_d2a@t.com", db=db)
    tok_member = await register_and_login(client, "ls_d2m@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=200)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 80}, headers=auth(tok_admin))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 30}, headers=auth(tok_admin))
    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 60}, headers=auth(tok_member))

    # Admin quitte : libère 80 - 30 = 50
    await leave_session(client, tok_admin, sess["id"])

    detail = (await get_session(client, tok_member, sess["id"])).json()
    # Only member's 60 count now
    assert detail["total_pledged"] == 60


@pytest.mark.asyncio
async def test_druss_leave_total_completed_unchanged(client, db):
    """Le total completed de la session inclut toujours les complétions des membres partis."""
    tok_admin = await register_and_login(client, "ls_d3a@t.com", db=db)
    tok_member = await register_and_login(client, "ls_d3m@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=200)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 50}, headers=auth(tok_admin))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 30}, headers=auth(tok_admin))
    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 40}, headers=auth(tok_member))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 20}, headers=auth(tok_member))

    await leave_session(client, tok_admin, sess["id"])

    detail = (await get_session(client, tok_member, sess["id"])).json()
    # Both completed counts preserved: 30 + 20
    assert detail["total_completed"] == 50


@pytest.mark.asyncio
async def test_wird_leave(client, db):
    """Quitter une session Wird : vocabulaire correct (récitations)."""
    tok = await register_and_login(client, "ls_w1@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=100,
                                session_type="wird", content_name="SubhanAllah")

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 60}, headers=auth(tok))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 10}, headers=auth(tok))

    resp = await leave_session(client, tok, sess["id"])
    assert resp.status_code == 200
    data = resp.json()
    assert data["session_type"] == "wird"
    assert data["preserved_count"] == 10
    assert data["released_count"] == 50
    assert "récitation" in data["released_label"].lower()


# ---------------------------------------------------------------------------
# Quran
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_quran_leave_preserves_completed_juz(client, db):
    """Quitter une session Quran : les juz lus gardent user_id et reçoivent left_at."""
    tok = await register_and_login(client, "ls_q1@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    detail = (await get_session(client, tok, sess["id"])).json()
    all_juz = detail["juz_assignments"]

    # Réserver les 3 premiers juz
    juz_ids = [j["id"] for j in all_juz[:3]]
    await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve",
                      json={"juz_ids": juz_ids}, headers=auth(tok))

    # Compléter le premier
    await client.post(f"/api/v1/sessions/{sess['id']}/juz/complete",
                      json={"juz_ids": [juz_ids[0]]}, headers=auth(tok))

    resp = await leave_session(client, tok, sess["id"])
    assert resp.status_code == 200
    data = resp.json()
    assert data["preserved_count"] == 1  # 1 juz lu préservé
    assert data["released_count"] == 2   # 2 juz non lus libérés


@pytest.mark.asyncio
async def test_quran_leave_releases_unreserved_juz(client, db):
    """Juz réservés non lus redeviennent disponibles (user_id=NULL)."""
    tok_a = await register_and_login(client, "ls_q2a@t.com", db=db)
    tok_b = await register_and_login(client, "ls_q2b@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_quran_session(client, tok_a, comm["id"])

    detail = (await get_session(client, tok_a, sess["id"])).json()
    juz_ids = [j["id"] for j in detail["juz_assignments"][:2]]

    await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve",
                      json={"juz_ids": juz_ids}, headers=auth(tok_a))

    # A quitte : libère les 2 juz non lus
    await leave_session(client, tok_a, sess["id"])

    # B peut maintenant réserver ces juz
    resp = await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve",
                             json={"juz_ids": juz_ids}, headers=auth(tok_b))
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_quran_leave_total_completed_unchanged(client, db):
    """Total juz complétés de la session inchangé après le départ."""
    tok = await register_and_login(client, "ls_q3@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    detail = (await get_session(client, tok, sess["id"])).json()
    juz_ids = [j["id"] for j in detail["juz_assignments"][:3]]

    await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve",
                      json={"juz_ids": juz_ids}, headers=auth(tok))
    await client.post(f"/api/v1/sessions/{sess['id']}/juz/complete",
                      json={"juz_ids": juz_ids[:2]}, headers=auth(tok))

    await leave_session(client, tok, sess["id"])

    detail_after = (await get_session(client, tok, sess["id"])).json()
    assert detail_after["juz_completed"] == 2


# ---------------------------------------------------------------------------
# Erreurs
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_leave_without_active_contribution_400(client, db):
    """Quitter une session sans contribution active → 400."""
    tok = await register_and_login(client, "ls_e1@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"])

    resp = await leave_session(client, tok, sess["id"])
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_leave_nonexistent_session_404(client, db):
    """Session introuvable → 404."""
    tok = await register_and_login(client, "ls_e2@t.com", db=db)
    import uuid
    resp = await client.post(f"/api/v1/sessions/{uuid.uuid4()}/leave", headers=auth(tok))
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_leave_session_non_member_403(client, db):
    """Non-membre tente de quitter une session → 404 (communauté inaccessible)."""
    tok_admin = await register_and_login(client, "ls_e3a@t.com", db=db)
    tok_stranger = await register_and_login(client, "ls_e3s@t.com", db=db)
    comm = await create_community(client, tok_admin)
    sess = await create_session(client, tok_admin, comm["id"])

    resp = await leave_session(client, tok_stranger, sess["id"])
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Re-engagement
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_rejoin_after_leave_druss_preserves_completed(client, db):
    """Re-engagement après départ Druss : reserved_count remis, completed_count préservé (Option B)."""
    tok = await register_and_login(client, "ls_r1@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=200)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 50}, headers=auth(tok))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 30}, headers=auth(tok))

    await leave_session(client, tok, sess["id"])

    # Re-engagement
    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 40}, headers=auth(tok))
    assert resp.status_code == 200
    data = resp.json()
    assert data["reserved_count"] == 40
    assert data["completed_count"] == 30  # historical completed preserved


@pytest.mark.asyncio
async def test_rejoin_quran_can_rereserve_released_juz(client, db):
    """Après départ Quran, le membre peut réserver les juz qu'il avait libérés."""
    tok = await register_and_login(client, "ls_r2@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    detail = (await get_session(client, tok, sess["id"])).json()
    juz_ids = [j["id"] for j in detail["juz_assignments"][:2]]

    await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve",
                      json={"juz_ids": juz_ids}, headers=auth(tok))
    await leave_session(client, tok, sess["id"])

    # Re-reserve the same juz
    resp = await client.post(f"/api/v1/sessions/{sess['id']}/juz/reserve",
                             json={"juz_ids": juz_ids}, headers=auth(tok))
    assert resp.status_code == 200


# ---------------------------------------------------------------------------
# Participant visibility
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_left_member_still_in_contributions_list(client, db):
    """Après le départ, le membre apparaît toujours dans la liste avec session_left_at non-null."""
    tok_admin = await register_and_login(client, "ls_v1a@t.com", db=db)
    tok_member = await register_and_login(client, "ls_v1m@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 50}, headers=auth(tok_member))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 20}, headers=auth(tok_member))

    await leave_session(client, tok_member, sess["id"])

    detail = (await get_session(client, tok_admin, sess["id"])).json()
    contribs = detail["contributions"]

    # Find the departed member's contribution
    me_tok_member_id = (await client.get("/api/v1/auth/me", headers=auth(tok_member))).json()["id"]
    member_contrib = next((c for c in contribs if c["user_id"] == me_tok_member_id), None)

    assert member_contrib is not None
    assert member_contrib["session_left_at"] is not None
    assert member_contrib["completed_count"] == 20


# ---------------------------------------------------------------------------
# Critical : session leave unblocks community leave
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_leave_session_unblocks_community_leave(client, db):
    """Scénario critique : membre quitte la session Druss, puis peut quitter la communauté."""
    tok_admin = await register_and_login(client, "ls_c1a@t.com", db=db)
    tok_member = await register_and_login(client, "ls_c1m@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 50}, headers=auth(tok_member))
    await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 30}, headers=auth(tok_member))

    # Community leave blocked
    resp = await client.post(f"/api/v1/communities/{comm['id']}/leave", headers=auth(tok_member))
    assert resp.status_code == 400
    assert resp.json()["detail"]["blocking_reason"] == "active_reservations"

    # Leave the session first
    resp = await leave_session(client, tok_member, sess["id"])
    assert resp.status_code == 200

    # Now community leave should succeed
    resp = await client.post(f"/api/v1/communities/{comm['id']}/leave", headers=auth(tok_member))
    assert resp.status_code == 200
    assert resp.json()["can_leave"] is True
