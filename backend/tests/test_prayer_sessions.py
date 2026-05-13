import pytest

from tests.helpers import auth, create_community, create_session, join_community, register_and_login


@pytest.mark.asyncio
async def test_create_session_admin_only(client):
    tok_admin = await register_and_login(client, "s_admin@t.com")
    tok_member = await register_and_login(client, "s_member@t.com")
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["code_invitation"])

    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"titre": "X", "type_priere": "X", "objectif_total": 100},
        headers=auth(tok_member),
    )
    assert resp.status_code == 403

    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"titre": "X", "type_priere": "X", "objectif_total": 100},
        headers=auth(tok_admin),
    )
    assert resp.status_code == 201


@pytest.mark.asyncio
async def test_objectif_zero_rejected(client):
    tok = await register_and_login(client, "s_zero@t.com")
    comm = await create_community(client, tok)
    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"titre": "X", "type_priere": "X", "objectif_total": 0},
        headers=auth(tok),
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_over_reservation_blocked(client):
    tok_a = await register_and_login(client, "s_alice@t.com")
    tok_b = await register_and_login(client, "s_bob@t.com")
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["code_invitation"])
    sess = await create_session(client, tok_a, comm["id"], objectif_total=1000)

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 600}, headers=auth(tok_a))
    assert resp.status_code == 200

    # Il reste 400 — Bob demande 500 : refusé
    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 500}, headers=auth(tok_b))
    assert resp.status_code == 400
    assert "400" in str(resp.status_code)

    # Bob demande 400 : accepté
    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 400}, headers=auth(tok_b))
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_reserve_replaces_not_adds(client):
    tok = await register_and_login(client, "s_replace@t.com")
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], objectif_total=1000)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 300}, headers=auth(tok))
    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 500}, headers=auth(tok))

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assert resp.json()["total_reserve"] == 500  # remplace, n'additionne pas


@pytest.mark.asyncio
async def test_progress_exceeds_reserve_blocked(client):
    tok = await register_and_login(client, "s_prog@t.com")
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], objectif_total=1000)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 300}, headers=auth(tok))

    # 400 > 300 : refusé
    resp = await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"montant_complete": 400}, headers=auth(tok))
    assert resp.status_code == 400

    # 300 exact : accepté
    resp = await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"montant_complete": 300}, headers=auth(tok))
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_progress_without_reserve(client):
    tok = await register_and_login(client, "s_noreserve@t.com")
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"])

    resp = await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"montant_complete": 10}, headers=auth(tok))
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_session_detail_aggregation(client):
    tok_a = await register_and_login(client, "s_agg_a@t.com")
    tok_b = await register_and_login(client, "s_agg_b@t.com")
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["code_invitation"])
    sess = await create_session(client, tok_a, comm["id"], objectif_total=1000)
    sid = sess["id"]

    await client.post(f"/api/v1/sessions/{sid}/reserve", json={"montant": 400}, headers=auth(tok_a))
    await client.post(f"/api/v1/sessions/{sid}/reserve", json={"montant": 300}, headers=auth(tok_b))
    await client.patch(f"/api/v1/sessions/{sid}/progress", json={"montant_complete": 200}, headers=auth(tok_a))
    await client.patch(f"/api/v1/sessions/{sid}/progress", json={"montant_complete": 150}, headers=auth(tok_b))

    resp = await client.get(f"/api/v1/sessions/{sid}", headers=auth(tok_a))
    data = resp.json()
    assert data["total_reserve"] == 700
    assert data["total_complete"] == 350
    assert data["pourcentage"] == 35.0
    assert len(data["contributions"]) == 2


@pytest.mark.asyncio
async def test_close_session(client):
    tok = await register_and_login(client, "s_close@t.com")
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"])

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok))
    assert resp.status_code == 200
    assert resp.json()["status"] == "complete"

    # Clôturer une session déjà clôturée : 400
    resp = await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok))
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reserve_on_closed_session(client):
    tok = await register_and_login(client, "s_closed@t.com")
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"])
    await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok))

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 100}, headers=auth(tok))
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reduce_reserve_caps_progress(client):
    """Réduire une réservation en-dessous du montant complété ajuste montant_complete."""
    tok = await register_and_login(client, "s_cap@t.com")
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], objectif_total=1000)
    sid = sess["id"]

    await client.post(f"/api/v1/sessions/{sid}/reserve", json={"montant": 500}, headers=auth(tok))
    await client.patch(f"/api/v1/sessions/{sid}/progress", json={"montant_complete": 400}, headers=auth(tok))

    # Réduit la réservation à 300 (< 400 complétés) — progress doit être capé
    resp = await client.post(f"/api/v1/sessions/{sid}/reserve", json={"montant": 300}, headers=auth(tok))
    assert resp.status_code == 200
    data = resp.json()
    assert data["montant_reserve"] == 300
    assert data["montant_complete"] == 300  # capé


@pytest.mark.asyncio
async def test_update_session_objectif_below_reserve(client):
    tok = await register_and_login(client, "s_upd@t.com")
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], objectif_total=1000)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"montant": 600}, headers=auth(tok))

    # Baisser l'objectif à 500 alors que 600 sont réservés : refusé
    resp = await client.patch(
        f"/api/v1/sessions/{sess['id']}",
        json={"objectif_total": 500},
        headers=auth(tok),
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_leave_community_sole_admin_blocked(client):
    tok = await register_and_login(client, "s_leave@t.com")
    comm = await create_community(client, tok)

    resp = await client.post(f"/api/v1/communities/{comm['id']}/leave", headers=auth(tok))
    assert resp.status_code == 400
    assert "administrateur" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_leave_community_as_member(client):
    tok_admin = await register_and_login(client, "s_la@t.com")
    tok_member = await register_and_login(client, "s_lm@t.com")
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["code_invitation"])

    resp = await client.post(f"/api/v1/communities/{comm['id']}/leave", headers=auth(tok_member))
    assert resp.status_code == 204
