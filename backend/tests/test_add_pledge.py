import pytest

from tests.helpers import auth, create_community, create_session, join_community, register_and_login


async def _reserve(client, session_id: str, count: int, token: str):
    resp = await client.post(
        f"/api/v1/sessions/{session_id}/reserve",
        json={"count": count},
        headers=auth(token),
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


async def _add_pledge(client, session_id: str, additional: int, token: str):
    return await client.post(
        f"/api/v1/sessions/{session_id}/pledge/add",
        json={"additional_count": additional},
        headers=auth(token),
    )


@pytest.mark.asyncio
async def test_add_pledge_increases_reserved_count(client, db):
    """Ajouter à la pledge augmente reserved_count sans écraser completed_count."""
    tok = await register_and_login(client, "ap_ok@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=1000)

    contrib = await _reserve(client, sess["id"], 100, tok)
    assert contrib["reserved_count"] == 100

    resp = await _add_pledge(client, sess["id"], 50, tok)
    assert resp.status_code == 200
    data = resp.json()
    assert data["reserved_count"] == 150
    assert data["completed_count"] == 0


@pytest.mark.asyncio
async def test_add_pledge_without_prior_contribution_rejected(client, db):
    """Sans engagement initial, l'ajout retourne 400."""
    tok = await register_and_login(client, "ap_nopledge@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=500)

    resp = await _add_pledge(client, sess["id"], 50, tok)
    assert resp.status_code == 400
    assert "engager" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_add_pledge_exceeds_available_rejected(client, db):
    """Dépasser l'objectif communautaire retourne 400 avec le restant dispo."""
    tok_a = await register_and_login(client, "ap_exceeda@t.com", db=db)
    tok_b = await register_and_login(client, "ap_exceexb@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_session(client, tok_a, comm["id"], target_count=1000)

    # A prend 600, B prend 300 → reste 100
    await _reserve(client, sess["id"], 600, tok_a)
    await _reserve(client, sess["id"], 300, tok_b)

    # A tente d'ajouter 200 alors qu'il ne reste que 100
    resp = await _add_pledge(client, sess["id"], 200, tok_a)
    assert resp.status_code == 400
    detail = resp.json()["detail"]
    assert "100" in detail


@pytest.mark.asyncio
async def test_add_pledge_negative_count_rejected(client, db):
    """additional_count <= 0 est rejeté par la validation Pydantic (422)."""
    tok = await register_and_login(client, "ap_neg@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=500)
    await _reserve(client, sess["id"], 100, tok)

    resp = await _add_pledge(client, sess["id"], 0, tok)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_add_pledge_quran_session_rejected(client, db):
    """L'endpoint est réservé aux sessions Druss/Wird."""
    tok = await register_and_login(client, "ap_quran@t.com", db=db)
    comm = await create_community(client, tok)
    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "quran", "title": "Khatm", "khatm_repetitions": 1},
        headers=auth(tok),
    )
    assert resp.status_code == 201
    sess = resp.json()

    resp = await _add_pledge(client, sess["id"], 1, tok)
    assert resp.status_code == 400
    assert "Coran" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_add_pledge_inactive_session_rejected(client, db):
    """Impossible d'ajouter à une session clôturée."""
    tok = await register_and_login(client, "ap_inactive@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=500)
    await _reserve(client, sess["id"], 100, tok)

    # Clôturer la session
    await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok))

    resp = await _add_pledge(client, sess["id"], 50, tok)
    assert resp.status_code == 400
    assert "non active" in resp.json()["detail"]

