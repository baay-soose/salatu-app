"""Tests for PATCH /sessions/{id}/progress — incremental mode."""
import pytest

from tests.helpers import auth, create_community, create_session, register_and_login


async def reserve(client, tok, session_id, count):
    return await client.post(
        f"/api/v1/sessions/{session_id}/reserve", json={"count": count}, headers=auth(tok)
    )


async def progress(client, tok, session_id, increment):
    return await client.patch(
        f"/api/v1/sessions/{session_id}/progress", json={"increment": increment}, headers=auth(tok)
    )


@pytest.mark.asyncio
async def test_increment_adds_to_completed(client, db):
    """L'incrément s'additionne au completed_count existant."""
    tok = await register_and_login(client, "pi_add@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=6000)

    await reserve(client, tok, sess["id"], 6000)

    resp = await progress(client, tok, sess["id"], 2277)
    assert resp.status_code == 200
    assert resp.json()["completed_count"] == 2277

    resp = await progress(client, tok, sess["id"], 1915)
    assert resp.status_code == 200
    assert resp.json()["completed_count"] == 4192  # 2277 + 1915


@pytest.mark.asyncio
async def test_increment_exceeds_remaining_blocked(client, db):
    """Incrément qui ferait dépasser le reserved_count → 400."""
    tok = await register_and_login(client, "pi_over@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=300)

    await reserve(client, tok, sess["id"], 300)
    await progress(client, tok, sess["id"], 250)  # completed = 250, remaining = 50

    resp = await progress(client, tok, sess["id"], 100)  # 250 + 100 = 350 > 300
    assert resp.status_code == 400
    assert "50" in resp.json()["detail"]  # remaining mentioned in error


@pytest.mark.asyncio
async def test_increment_zero_rejected(client, db):
    """Incrément de 0 → 422 (validation Pydantic gt=0)."""
    tok = await register_and_login(client, "pi_zero@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=100)

    await reserve(client, tok, sess["id"], 100)

    resp = await progress(client, tok, sess["id"], 0)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_increment_negative_rejected(client, db):
    """Incrément négatif → 422 (validation Pydantic gt=0)."""
    tok = await register_and_login(client, "pi_neg@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=100)

    await reserve(client, tok, sess["id"], 100)

    resp = await progress(client, tok, sess["id"], -10)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_increment_no_active_contribution_404(client, db):
    """Aucune contribution active (left_at non-null) → 404."""
    tok = await register_and_login(client, "pi_left@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=100)

    await reserve(client, tok, sess["id"], 50)
    # Leave session → contribution left_at set
    await client.post(f"/api/v1/sessions/{sess['id']}/leave", headers=auth(tok))

    resp = await progress(client, tok, sess["id"], 10)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_increment_non_member_403(client, db):
    """Non-membre tente de déclarer progression → 404 (communauté inaccessible)."""
    tok_admin = await register_and_login(client, "pi_nma@t.com", db=db)
    tok_stranger = await register_and_login(client, "pi_nms@t.com", db=db)
    comm = await create_community(client, tok_admin)
    sess = await create_session(client, tok_admin, comm["id"], target_count=100)

    await reserve(client, tok_admin, sess["id"], 100)

    resp = await progress(client, tok_stranger, sess["id"], 10)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_increment_exact_remaining_succeeds(client, db):
    """Incrément exact du remaining → completed_count = reserved_count."""
    tok = await register_and_login(client, "pi_exact@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=100)

    await reserve(client, tok, sess["id"], 100)
    await progress(client, tok, sess["id"], 60)  # completed = 60, remaining = 40

    resp = await progress(client, tok, sess["id"], 40)  # complete
    assert resp.status_code == 200
    data = resp.json()
    assert data["completed_count"] == 100
    assert data["reserved_count"] == 100
