"""Tests for re-engagement after session leave — new Contribution is created."""
import uuid as uuid_module

import pytest
from sqlalchemy import func, select

from app.models.contribution import Contribution
from tests.helpers import (
    auth,
    create_community,
    create_session,
    join_community,
    register_and_login,
)


async def reserve(client, tok, session_id, count):
    return await client.post(
        f"/api/v1/sessions/{session_id}/reserve", json={"count": count}, headers=auth(tok)
    )


async def progress(client, tok, session_id, increment):
    return await client.patch(
        f"/api/v1/sessions/{session_id}/progress",
        json={"increment": increment},
        headers=auth(tok),
    )


async def leave_session(client, tok, session_id):
    return await client.post(f"/api/v1/sessions/{session_id}/leave", headers=auth(tok))


@pytest.mark.asyncio
async def test_rejoin_creates_new_contribution_in_db(client, db):
    """Après leave, un nouveau pledge crée une 2e ligne en DB (left et active)."""
    tok = await register_and_login(client, "pal_new@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=200)

    user_id = uuid_module.UUID((await client.get("/api/v1/auth/me", headers=auth(tok))).json()["id"])

    await reserve(client, tok, sess["id"], 50)
    await progress(client, tok, sess["id"], 30)
    await leave_session(client, tok, sess["id"])

    await reserve(client, tok, sess["id"], 40)  # re-engage

    count = await db.scalar(
        select(func.count()).where(
            Contribution.session_id == uuid_module.UUID(sess["id"]),
            Contribution.user_id == user_id,
        )
    )
    assert count == 2  # 1 old (left_at set) + 1 new (active)


@pytest.mark.asyncio
async def test_new_contribution_starts_at_zero(client, db):
    """La nouvelle Contribution démarre avec completed_count=0."""
    tok = await register_and_login(client, "pal_zero@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=200)

    await reserve(client, tok, sess["id"], 50)
    await progress(client, tok, sess["id"], 30)  # completed = 30
    await leave_session(client, tok, sess["id"])

    resp = await reserve(client, tok, sess["id"], 40)
    assert resp.status_code == 200
    assert resp.json()["completed_count"] == 0  # fresh start


@pytest.mark.asyncio
async def test_pledged_pool_reflects_only_active_contribution(client, db):
    """total_pledged reflète uniquement la Contribution active (pas l'ancienne partie)."""
    tok = await register_and_login(client, "pal_pool@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=200)

    await reserve(client, tok, sess["id"], 80)
    await leave_session(client, tok, sess["id"])

    await reserve(client, tok, sess["id"], 30)  # new smaller engagement

    detail = (await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))).json()
    assert detail["total_pledged"] == 30  # only the new active contribution


@pytest.mark.asyncio
async def test_completed_pool_includes_old_and_new(client, db):
    """total_completed compte toutes les contributions (anciennes + nouvelles)."""
    tok = await register_and_login(client, "pal_comp@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=200)

    await reserve(client, tok, sess["id"], 50)
    await progress(client, tok, sess["id"], 30)  # old contribution: completed = 30
    await leave_session(client, tok, sess["id"])

    await reserve(client, tok, sess["id"], 40)
    await progress(client, tok, sess["id"], 10)  # new contribution: completed = 10

    detail = (await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))).json()
    assert detail["total_completed"] == 40  # 30 (old preserved) + 10 (new)


@pytest.mark.asyncio
async def test_no_two_active_contributions_simultaneously(client, db):
    """Garantie applicative : jamais 2 Contributions actives simultanément."""
    tok = await register_and_login(client, "pal_dual@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=200)

    user_id = uuid_module.UUID((await client.get("/api/v1/auth/me", headers=auth(tok))).json()["id"])

    await reserve(client, tok, sess["id"], 50)
    # Modify existing active contribution (should update, not create new)
    await reserve(client, tok, sess["id"], 60)

    active_count = await db.scalar(
        select(func.count()).where(
            Contribution.session_id == uuid_module.UUID(sess["id"]),
            Contribution.user_id == user_id,
            Contribution.left_at.is_(None),
        )
    )
    assert active_count == 1  # still only one active


@pytest.mark.asyncio
async def test_multiple_leave_rejoin_cycles(client, db):
    """Plusieurs cycles leave/rejoin créent chacun une nouvelle Contribution."""
    tok = await register_and_login(client, "pal_cycle@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_session(client, tok, comm["id"], target_count=300)

    user_id = uuid_module.UUID((await client.get("/api/v1/auth/me", headers=auth(tok))).json()["id"])

    # Cycle 1
    await reserve(client, tok, sess["id"], 50)
    await progress(client, tok, sess["id"], 20)
    await leave_session(client, tok, sess["id"])

    # Cycle 2
    await reserve(client, tok, sess["id"], 30)
    await progress(client, tok, sess["id"], 10)
    await leave_session(client, tok, sess["id"])

    # Cycle 3
    await reserve(client, tok, sess["id"], 20)

    total_count = await db.scalar(
        select(func.count()).where(
            Contribution.session_id == uuid_module.UUID(sess["id"]),
            Contribution.user_id == user_id,
        )
    )
    assert total_count == 3  # one per cycle

    detail = (await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))).json()
    assert detail["total_completed"] == 30  # 20 + 10 + 0
    assert detail["total_pledged"] == 20    # only last active
