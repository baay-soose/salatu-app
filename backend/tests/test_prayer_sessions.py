import pytest

from tests.helpers import auth, create_community, create_session, join_community, register_and_login


@pytest.mark.asyncio
async def test_create_session_admin_only(client, db):
    tok_admin = await register_and_login(client, "s_admin@t.com", db=db)
    tok_member = await register_and_login(client, "s_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "wird", "title": "Session X", "content_name": "test dhikr", "target_count": 100},
        headers=auth(tok_member),
    )
    assert resp.status_code == 403

    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "wird", "title": "Session X", "content_name": "test dhikr", "target_count": 100},
        headers=auth(tok_admin),
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["session_type"] == "wird"
    assert data["content_name"] == "test dhikr"


@pytest.mark.asyncio
async def test_objectif_zero_rejected(client, db):
    tok = await register_and_login(client, "s_zero@t.com", db=db)
    comm = await create_community(client, tok)
    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "wird", "title": "Session X", "content_name": "test dhikr", "target_count": 0},
        headers=auth(tok),
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_create_druss_session(client, db):
    tok = await register_and_login(client, "s_druss@t.com", db=db)
    comm = await create_community(client, tok)
    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={
            "session_type": "druss",
            "title": "Jalsa Simafine",
            "content_name": "Simafine Naby",
            "target_count": 500,
        },
        headers=auth(tok),
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["session_type"] == "druss"
    assert data["content_name"] == "Simafine Naby"
    assert data["target_count"] == 500
    assert data["khatm_repetitions"] is None


@pytest.mark.asyncio
async def test_over_reservation_blocked(client, db):
    tok_a = await register_and_login(client, "s_alice@t.com", db=db)
    tok_b = await register_and_login(client, "s_bob@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_session(client, tok_a, comm["id"], target_count=1000)

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 600}, headers=auth(tok_a))
    assert resp.status_code == 200

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 500}, headers=auth(tok_b))
    assert resp.status_code == 400

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 400}, headers=auth(tok_b))
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_reserve_replaces_not_adds(client, db):
    tok = await register_and_login(client, "s_replace@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=1000)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 300}, headers=auth(tok))
    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 500}, headers=auth(tok))

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assert resp.json()["total_pledged"] == 500


@pytest.mark.asyncio
async def test_progress_exceeds_reserve_blocked(client, db):
    tok = await register_and_login(client, "s_prog@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=1000)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 300}, headers=auth(tok))

    resp = await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 400}, headers=auth(tok))
    assert resp.status_code == 400

    resp = await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 300}, headers=auth(tok))
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_progress_without_reserve(client, db):
    tok = await register_and_login(client, "s_noreserve@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"])

    resp = await client.patch(f"/api/v1/sessions/{sess['id']}/progress", json={"completed_count": 10}, headers=auth(tok))
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_session_detail_aggregation(client, db):
    tok_a = await register_and_login(client, "s_agg_a@t.com", db=db)
    tok_b = await register_and_login(client, "s_agg_b@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_session(client, tok_a, comm["id"], target_count=1000)
    sid = sess["id"]

    await client.post(f"/api/v1/sessions/{sid}/reserve", json={"count": 400}, headers=auth(tok_a))
    await client.post(f"/api/v1/sessions/{sid}/reserve", json={"count": 300}, headers=auth(tok_b))
    await client.patch(f"/api/v1/sessions/{sid}/progress", json={"completed_count": 200}, headers=auth(tok_a))
    await client.patch(f"/api/v1/sessions/{sid}/progress", json={"completed_count": 150}, headers=auth(tok_b))

    resp = await client.get(f"/api/v1/sessions/{sid}", headers=auth(tok_a))
    data = resp.json()
    assert data["total_pledged"] == 700
    assert data["total_completed"] == 350
    assert data["completion_percentage"] == 35.0
    assert len(data["contributions"]) == 2
    # Champs Quran vides pour une session WIRD
    assert data["juz_total"] is None
    assert data["juz_assignments"] == []


@pytest.mark.asyncio
async def test_close_session(client, db):
    tok = await register_and_login(client, "s_close@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"])

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok))
    assert resp.status_code == 200
    assert resp.json()["status"] == "complete"

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok))
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reserve_on_closed_session(client, db):
    tok = await register_and_login(client, "s_closed@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"])
    await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok))

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 100}, headers=auth(tok))
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reduce_reserve_caps_progress(client, db):
    tok = await register_and_login(client, "s_cap@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=1000)
    sid = sess["id"]

    await client.post(f"/api/v1/sessions/{sid}/reserve", json={"count": 500}, headers=auth(tok))
    await client.patch(f"/api/v1/sessions/{sid}/progress", json={"completed_count": 400}, headers=auth(tok))

    resp = await client.post(f"/api/v1/sessions/{sid}/reserve", json={"count": 300}, headers=auth(tok))
    assert resp.status_code == 200
    data = resp.json()
    assert data["reserved_count"] == 300
    assert data["completed_count"] == 300


@pytest.mark.asyncio
async def test_update_session_objectif_below_reserve(client, db):
    tok = await register_and_login(client, "s_upd@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=1000)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 600}, headers=auth(tok))

    resp = await client.patch(
        f"/api/v1/sessions/{sess['id']}",
        json={"target_count": 500},
        headers=auth(tok),
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reserve_quran_rejected_on_contribution_endpoint(client, db):
    """/reserve doit rejeter les sessions Coran avec 400."""
    tok = await register_and_login(client, "s_qrej@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "quran", "title": "Khatm", "khatm_repetitions": 1},
        headers=auth(tok),
    )
    sess_id = sess.json()["id"]

    resp = await client.post(
        f"/api/v1/sessions/{sess_id}/reserve",
        json={"count": 10},
        headers=auth(tok),
    )
    assert resp.status_code == 400
    assert "juz/reserve" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_progress_quran_rejected_on_contribution_endpoint(client, db):
    """PATCH /progress doit rejeter les sessions Coran avec 400."""
    tok = await register_and_login(client, "s_qprog@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "quran", "title": "Khatm", "khatm_repetitions": 1},
        headers=auth(tok),
    )
    sess_id = sess.json()["id"]

    resp = await client.patch(
        f"/api/v1/sessions/{sess_id}/progress",
        json={"completed_count": 5},
        headers=auth(tok),
    )
    assert resp.status_code == 400
    assert "juz/complete" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_leave_community_sole_admin_blocked(client, db):
    tok = await register_and_login(client, "s_leave@t.com", db=db)
    comm = await create_community(client, tok)

    # Seul admin + seul membre → départ autorisé (communauté devient inactive)
    resp = await client.post(f"/api/v1/communities/{comm['id']}/leave", headers=auth(tok))
    assert resp.status_code == 200
    data = resp.json()
    assert data["can_leave"] is True
    assert data["is_last_member"] is True
    assert data["community_becomes_inactive"] is True


@pytest.mark.asyncio
async def test_leave_community_as_member(client, db):
    tok_admin = await register_and_login(client, "s_la@t.com", db=db)
    tok_member = await register_and_login(client, "s_lm@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    resp = await client.post(f"/api/v1/communities/{comm['id']}/leave", headers=auth(tok_member))
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_delete_session_admin_only(client, db):
    tok_admin = await register_and_login(client, "s_del_admin@t.com", db=db)
    tok_member = await register_and_login(client, "s_del_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"])

    resp = await client.delete(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_member))
    assert resp.status_code == 403

    resp = await client.delete(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_admin))
    assert resp.status_code == 204

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_admin))
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_delete_session_cascade(client, db):
    tok = await register_and_login(client, "s_del_cascade@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=1000)

    await client.post(f"/api/v1/sessions/{sess['id']}/reserve", json={"count": 500}, headers=auth(tok))

    resp = await client.delete(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assert resp.status_code == 204

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_update_community_admin_only(client, db):
    tok_admin = await register_and_login(client, "s_upd_comm_admin@t.com", db=db)
    tok_member = await register_and_login(client, "s_upd_comm_member@t.com", db=db)
    comm = await create_community(client, tok_admin, name="Communauté initiale")
    await join_community(client, tok_member, comm["invitation_code"])

    resp = await client.patch(
        f"/api/v1/communities/{comm['id']}",
        json={"name": "Nouveau nom"},
        headers=auth(tok_member),
    )
    assert resp.status_code == 403

    resp = await client.patch(
        f"/api/v1/communities/{comm['id']}",
        json={"name": "Nouveau nom", "description": "Nouvelle description"},
        headers=auth(tok_admin),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["name"] == "Nouveau nom"
    assert data["description"] == "Nouvelle description"

