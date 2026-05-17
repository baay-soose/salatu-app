"""Tests pour PATCH /auth/me et POST /auth/me/change-password (Session 16.5)."""
from unittest.mock import patch

import pytest
from sqlalchemy import select

from app.models.user import User
from tests.helpers import auth, register_and_login


REGISTER_PAYLOAD = {
    "email": "profile_user@t.com",
    "full_name": "Profile User",
    "password": "motdepasse123",
}


async def _make_user_and_token(client, db) -> str:
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        token = await register_and_login(
            client,
            REGISTER_PAYLOAD["email"],
            REGISTER_PAYLOAD["full_name"],
            db=db,
        )
    return token


# ---------------------------------------------------------------------------
# PATCH /auth/me
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_update_profile_name(client, db):
    """PATCH /me avec un nom valide → 200, nom mis à jour en base."""
    token = await _make_user_and_token(client, db)
    resp = await client.patch(
        "/api/v1/auth/me",
        json={"full_name": "Nouveau Nom"},
        headers=auth(token),
    )
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "Nouveau Nom"

    db.expire_all()
    result = await db.execute(select(User).where(User.email == REGISTER_PAYLOAD["email"]))
    user = result.scalar_one()
    assert user.full_name == "Nouveau Nom"


@pytest.mark.asyncio
async def test_update_profile_strips_whitespace(client, db):
    """Le nom est nettoyé des espaces superflus."""
    token = await _make_user_and_token(client, db)
    resp = await client.patch(
        "/api/v1/auth/me",
        json={"full_name": "  Nom Propre  "},
        headers=auth(token),
    )
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "Nom Propre"


@pytest.mark.asyncio
async def test_update_profile_name_too_short(client, db):
    """Nom trop court (< 2 caractères) → 422."""
    token = await _make_user_and_token(client, db)
    resp = await client.patch(
        "/api/v1/auth/me",
        json={"full_name": "X"},
        headers=auth(token),
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_update_profile_requires_auth(client, db):
    """Sans token → 401."""
    resp = await client.patch("/api/v1/auth/me", json={"full_name": "Test"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_update_profile_email_ignored(client, db):
    """Le schéma n'accepte pas d'email — champ ignoré, email inchangé."""
    token = await _make_user_and_token(client, db)
    resp = await client.patch(
        "/api/v1/auth/me",
        json={"full_name": "Valid Name", "email": "hacker@evil.com"},
        headers=auth(token),
    )
    assert resp.status_code == 200
    assert resp.json()["email"] == REGISTER_PAYLOAD["email"]


# ---------------------------------------------------------------------------
# POST /auth/me/change-password
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_change_password_success(client, db):
    """Changement de mot de passe avec bon ancien mot de passe → 200."""
    token = await _make_user_and_token(client, db)
    resp = await client.post(
        "/api/v1/auth/me/change-password",
        json={
            "current_password": "motdepasse123",
            "new_password": "nouveauMDP456",
        },
        headers=auth(token),
    )
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_change_password_sets_password_changed_at(client, db):
    """Après le changement, password_changed_at est défini."""
    token = await _make_user_and_token(client, db)
    await client.post(
        "/api/v1/auth/me/change-password",
        json={"current_password": "motdepasse123", "new_password": "nouveauMDP456"},
        headers=auth(token),
    )
    db.expire_all()
    result = await db.execute(select(User).where(User.email == REGISTER_PAYLOAD["email"]))
    user = result.scalar_one()
    assert user.password_changed_at is not None


@pytest.mark.asyncio
async def test_change_password_wrong_current(client, db):
    """Mauvais ancien mot de passe → 400."""
    token = await _make_user_and_token(client, db)
    resp = await client.post(
        "/api/v1/auth/me/change-password",
        json={"current_password": "mauvaisMotDePasse", "new_password": "nouveauMDP456"},
        headers=auth(token),
    )
    assert resp.status_code == 400
    assert "actuel incorrect" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_change_password_same_as_current(client, db):
    """Nouveau mot de passe identique à l'ancien → 400."""
    token = await _make_user_and_token(client, db)
    resp = await client.post(
        "/api/v1/auth/me/change-password",
        json={"current_password": "motdepasse123", "new_password": "motdepasse123"},
        headers=auth(token),
    )
    assert resp.status_code == 400
    assert "différent" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_change_password_invalid_new_password(client, db):
    """Nouveau mot de passe trop court → 422."""
    token = await _make_user_and_token(client, db)
    resp = await client.post(
        "/api/v1/auth/me/change-password",
        json={"current_password": "motdepasse123", "new_password": "court1"},
        headers=auth(token),
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_change_password_requires_auth(client, db):
    """Sans token → 401."""
    resp = await client.post(
        "/api/v1/auth/me/change-password",
        json={"current_password": "motdepasse123", "new_password": "nouveauMDP456"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_old_jwt_invalid_after_change_password(client, db):
    """CRITICAL: L'ancien JWT est invalide après changement de mot de passe → 401."""
    token = await _make_user_and_token(client, db)

    # Token works before change
    resp = await client.get("/api/v1/auth/me", headers=auth(token))
    assert resp.status_code == 200

    await client.post(
        "/api/v1/auth/me/change-password",
        json={"current_password": "motdepasse123", "new_password": "nouveauMDP456"},
        headers=auth(token),
    )

    # Old token must be rejected
    resp = await client.get("/api/v1/auth/me", headers=auth(token))
    assert resp.status_code == 401
