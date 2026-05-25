import pytest

from tests.helpers import auth, create_community, create_session, join_community, register_and_login


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def get_notifications(client, token, **params):
    resp = await client.get("/api/v1/notifications/me", headers=auth(token), params=params)
    assert resp.status_code == 200
    return resp.json()


async def get_unread_count(client, token):
    resp = await client.get("/api/v1/notifications/me/unread-count", headers=auth(token))
    assert resp.status_code == 200
    return resp.json()["unread_count"]


async def reserve_and_progress(client, token, session_id, reserve_count, progress):
    await client.post(f"/api/v1/sessions/{session_id}/reserve", json={"count": reserve_count}, headers=auth(token))
    resp = await client.patch(f"/api/v1/sessions/{session_id}/progress", json={"increment": progress}, headers=auth(token))
    assert resp.status_code == 200


# ---------------------------------------------------------------------------
# GET /notifications/me
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_get_notifications_empty(client, db):
    tok = await register_and_login(client, "notif_empty@t.com", db=db)
    data = await get_notifications(client, tok)
    assert data["notifications"] == []
    assert data["total"] == 0
    assert data["unread_count"] == 0


@pytest.mark.asyncio
async def test_notifications_sorted_by_date_desc(client, db):
    tok_admin = await register_and_login(client, "notif_sort_admin@t.com", db=db)
    tok_member = await register_and_login(client, "notif_sort_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    # Create 3 sessions → 3 notifications for member
    for i in range(3):
        await client.post(
            f"/api/v1/communities/{comm['id']}/sessions",
            json={"session_type": "wird", "title": f"Session {i}", "content_name": "dhikr", "target_count": 100},
            headers=auth(tok_admin),
        )

    data = await get_notifications(client, tok_member)
    assert len(data["notifications"]) == 3
    dates = [n["created_at"] for n in data["notifications"]]
    assert dates == sorted(dates, reverse=True)


# ---------------------------------------------------------------------------
# GET /notifications/me/unread-count
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_unread_count_increments_on_new_notif(client, db):
    tok_admin = await register_and_login(client, "uc_admin@t.com", db=db)
    tok_member = await register_and_login(client, "uc_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    assert await get_unread_count(client, tok_member) == 0

    await create_session(client, tok_admin, comm["id"])
    assert await get_unread_count(client, tok_member) == 1

    await create_session(client, tok_admin, comm["id"])
    assert await get_unread_count(client, tok_member) == 2


# ---------------------------------------------------------------------------
# POST /notifications/{id}/read
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_mark_as_read_decrements_count(client, db):
    tok_admin = await register_and_login(client, "mar_admin@t.com", db=db)
    tok_member = await register_and_login(client, "mar_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    await create_session(client, tok_admin, comm["id"])

    data = await get_notifications(client, tok_member)
    notif_id = data["notifications"][0]["id"]

    assert await get_unread_count(client, tok_member) == 1
    resp = await client.post(f"/api/v1/notifications/{notif_id}/read", headers=auth(tok_member))
    assert resp.status_code == 200
    assert await get_unread_count(client, tok_member) == 0


@pytest.mark.asyncio
async def test_mark_as_read_twice_returns_404(client, db):
    tok_admin = await register_and_login(client, "mar2_admin@t.com", db=db)
    tok_member = await register_and_login(client, "mar2_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    await create_session(client, tok_admin, comm["id"])

    data = await get_notifications(client, tok_member)
    notif_id = data["notifications"][0]["id"]

    await client.post(f"/api/v1/notifications/{notif_id}/read", headers=auth(tok_member))
    resp = await client.post(f"/api/v1/notifications/{notif_id}/read", headers=auth(tok_member))
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_cannot_mark_other_users_notification(client, db):
    tok_a = await register_and_login(client, "cross_a@t.com", db=db)
    tok_b = await register_and_login(client, "cross_b@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    await create_session(client, tok_a, comm["id"])

    # B has a session_created notification
    data = await get_notifications(client, tok_b)
    notif_id = data["notifications"][0]["id"]

    # A tries to mark B's notification → 404 (user_id mismatch)
    resp = await client.post(f"/api/v1/notifications/{notif_id}/read", headers=auth(tok_a))
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# POST /notifications/mark-all-read
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_mark_all_read(client, db):
    tok_admin = await register_and_login(client, "mall_admin@t.com", db=db)
    tok_member = await register_and_login(client, "mall_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    await create_session(client, tok_admin, comm["id"])
    await create_session(client, tok_admin, comm["id"])

    assert await get_unread_count(client, tok_member) == 2

    resp = await client.post("/api/v1/notifications/mark-all-read", headers=auth(tok_member))
    assert resp.status_code == 200
    assert resp.json()["marked_count"] == 2
    assert await get_unread_count(client, tok_member) == 0


# ---------------------------------------------------------------------------
# E2E: promote → member_promoted + new_admin
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_promote_sends_notifications(client, db):
    tok_admin = await register_and_login(client, "promo_admin@t.com", db=db)
    tok_member = await register_and_login(client, "promo_member@t.com", db=db)
    tok_other = await register_and_login(client, "promo_other@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])
    await join_community(client, tok_other, comm["invitation_code"])

    # Get member's user_id
    detail = await client.get(f"/api/v1/communities/{comm['id']}", headers=auth(tok_admin))
    members = detail.json()["members"]
    member_uid = next(m["user_id"] for m in members if m["role"] == "membre" and m["full_name"] == "Promo_member")

    await client.post(
        f"/api/v1/communities/{comm['id']}/members/{member_uid}/promote",
        headers=auth(tok_admin),
    )

    # Promoted member gets member_promoted
    notifs = await get_notifications(client, tok_member)
    types = [n["type"] for n in notifs["notifications"]]
    assert "member_promoted" in types

    # Other members get new_admin
    notifs_other = await get_notifications(client, tok_other)
    types_other = [n["type"] for n in notifs_other["notifications"]]
    assert "new_admin" in types_other


# ---------------------------------------------------------------------------
# E2E: session created → session_created (all members except creator)
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_session_created_notifies_members(client, db):
    tok_admin = await register_and_login(client, "sc_admin@t.com", db=db)
    tok_m1 = await register_and_login(client, "sc_m1@t.com", db=db)
    tok_m2 = await register_and_login(client, "sc_m2@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_m1, comm["invitation_code"])
    await join_community(client, tok_m2, comm["invitation_code"])

    await create_session(client, tok_admin, comm["id"])

    # Members get notified
    for tok in [tok_m1, tok_m2]:
        data = await get_notifications(client, tok)
        assert any(n["type"] == "session_created" for n in data["notifications"])

    # Creator does NOT get notified
    data_admin = await get_notifications(client, tok_admin)
    assert not any(n["type"] == "session_created" for n in data_admin["notifications"])


# ---------------------------------------------------------------------------
# E2E: remove member → member_removed notification
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_remove_member_sends_notification(client, db):
    tok_admin = await register_and_login(client, "rm_admin@t.com", db=db)
    tok_member = await register_and_login(client, "rm_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_member, comm["invitation_code"])

    detail = await client.get(f"/api/v1/communities/{comm['id']}", headers=auth(tok_admin))
    member_uid = next(m["user_id"] for m in detail.json()["members"] if m["role"] == "membre")

    await client.delete(
        f"/api/v1/communities/{comm['id']}/members/{member_uid}",
        headers=auth(tok_admin),
    )

    data = await get_notifications(client, tok_member)
    assert any(n["type"] == "member_removed" for n in data["notifications"])


# ---------------------------------------------------------------------------
# E2E: milestones 50% → 75% → 100%
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_milestone_50_75_100(client, db):
    # target=100, admin reserves 60, member reserves 40
    # admin completes 50 → 50% → milestone_50
    # admin completes 10 more → 60% → no milestone
    # member completes 15 → 75% → milestone_75
    # member completes 25 → 100% → objective_reached
    tok_admin = await register_and_login(client, "ms_admin@t.com", db=db)
    tok_m = await register_and_login(client, "ms_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_m, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)
    sess_id = sess["id"]

    await client.post(f"/api/v1/sessions/{sess_id}/reserve", json={"count": 60}, headers=auth(tok_admin))
    await client.post(f"/api/v1/sessions/{sess_id}/reserve", json={"count": 40}, headers=auth(tok_m))

    # 50% milestone
    resp = await client.patch(f"/api/v1/sessions/{sess_id}/progress", json={"increment": 50}, headers=auth(tok_admin))
    assert resp.status_code == 200
    for tok in [tok_admin, tok_m]:
        data = await get_notifications(client, tok)
        assert any(n["type"] == "milestone_50" for n in data["notifications"])

    # 60% → no new milestone
    count_before = await get_unread_count(client, tok_m)
    await client.patch(f"/api/v1/sessions/{sess_id}/progress", json={"increment": 10}, headers=auth(tok_admin))
    assert await get_unread_count(client, tok_m) == count_before

    # 75% milestone (member contributes 15 → total=75)
    await client.patch(f"/api/v1/sessions/{sess_id}/progress", json={"increment": 15}, headers=auth(tok_m))
    for tok in [tok_admin, tok_m]:
        data = await get_notifications(client, tok)
        assert any(n["type"] == "milestone_75" for n in data["notifications"])

    # 100% milestone (member contributes remaining 25 → total=100)
    await client.patch(f"/api/v1/sessions/{sess_id}/progress", json={"increment": 25}, headers=auth(tok_m))
    for tok in [tok_admin, tok_m]:
        data = await get_notifications(client, tok)
        assert any(n["type"] == "objective_reached" for n in data["notifications"])


@pytest.mark.asyncio
async def test_milestone_not_reemitted(client, db):
    tok_admin = await register_and_login(client, "msnr_admin@t.com", db=db)
    comm = await create_community(client, tok_admin)
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)
    sess_id = sess["id"]

    await client.post(f"/api/v1/sessions/{sess_id}/reserve", json={"count": 100}, headers=auth(tok_admin))

    # Cross 50%
    await client.patch(f"/api/v1/sessions/{sess_id}/progress", json={"increment": 55}, headers=auth(tok_admin))

    data = await get_notifications(client, tok_admin)
    milestone_50_count = sum(1 for n in data["notifications"] if n["type"] == "milestone_50")
    assert milestone_50_count == 1

    # Update more within 50-75 range → no new milestone_50
    await client.patch(f"/api/v1/sessions/{sess_id}/progress", json={"increment": 5}, headers=auth(tok_admin))

    data = await get_notifications(client, tok_admin)
    milestone_50_count = sum(1 for n in data["notifications"] if n["type"] == "milestone_50")
    assert milestone_50_count == 1  # still only 1


# ---------------------------------------------------------------------------
# E2E: join new member → new_member notification to admins
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_new_member_notifies_admins(client, db):
    tok_admin = await register_and_login(client, "nm_admin@t.com", db=db)
    tok_new = await register_and_login(client, "nm_new@t.com", db=db)
    comm = await create_community(client, tok_admin)

    await join_community(client, tok_new, comm["invitation_code"])

    data = await get_notifications(client, tok_admin)
    assert any(n["type"] == "new_member" for n in data["notifications"])


# ---------------------------------------------------------------------------
# E2E: session closed → session_closed notification
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_session_closed_notifies_members(client, db):
    tok_admin = await register_and_login(client, "clz_admin@t.com", db=db)
    tok_m = await register_and_login(client, "clz_member@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_m, comm["invitation_code"])
    sess = await create_session(client, tok_admin, comm["id"])

    resp = await client.post(f"/api/v1/sessions/{sess['id']}/close", headers=auth(tok_admin))
    assert resp.status_code == 200

    data = await get_notifications(client, tok_m)
    assert any(n["type"] == "session_closed" for n in data["notifications"])
    # Closer does not receive the session_closed notification
    data_admin = await get_notifications(client, tok_admin)
    assert not any(n["type"] == "session_closed" for n in data_admin["notifications"])
