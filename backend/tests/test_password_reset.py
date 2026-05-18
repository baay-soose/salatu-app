"""Tests pour le flow forgot-password / reset-password (Session 15)."""
from datetime import timedelta

from app.core.datetime_utils import utcnow_naive
from unittest.mock import patch

import pytest
from sqlalchemy import select

from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from tests.helpers import auth, register_and_login


REGISTER_PAYLOAD = {
    "email": "reset_user@t.com",
    "full_name": "Reset User",
    "password": "motdepasse123",
}


async def _make_verified_user(client, db, email: str = REGISTER_PAYLOAD["email"]) -> User:
    """Register + verify email, return User ORM object."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json={**REGISTER_PAYLOAD, "email": email})
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one()
    user.email_verified = True
    await db.commit()
    db.expire_all()
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one()


async def _get_reset_token(db, user_id) -> PasswordResetToken:
    result = await db.execute(
        select(PasswordResetToken)
        .where(PasswordResetToken.user_id == user_id)
        .order_by(PasswordResetToken.created_at.desc())
    )
    tok = result.scalars().first()
    assert tok is not None
    return tok


# ---------------------------------------------------------------------------
# POST /auth/forgot-password
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_forgot_password_always_200(client, db):
    """forgot-password renvoie toujours 200 même si l'email n'existe pas (anti-énumération)."""
    resp = await client.post("/api/v1/auth/forgot-password", json={"email": "nonexistent@t.com"})
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_forgot_password_creates_token_for_verified_user(client, db):
    """forgot-password crée un token en base pour un utilisateur vérifié."""
    user = await _make_verified_user(client, db)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        resp = await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})
    assert resp.status_code == 200

    token = await _get_reset_token(db, user.id)
    assert token is not None
    assert token.used_at is None


@pytest.mark.asyncio
async def test_forgot_password_no_token_for_unverified_user(client, db):
    """forgot-password ne crée pas de token pour un email non vérifié."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    result = await db.execute(select(User).where(User.email == REGISTER_PAYLOAD["email"]))
    user = result.scalar_one()

    result = await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.user_id == user.id)
    )
    tokens = result.scalars().all()
    assert len(tokens) == 0


@pytest.mark.asyncio
async def test_forgot_password_multiple_requests_only_last_active(client, db):
    """Plusieurs demandes de réinit : seul le dernier token est actif."""
    user = await _make_verified_user(client, db)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    user_id = user.id
    db.expire_all()
    result = await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.user_id == user_id)
    )
    all_tokens = result.scalars().all()
    assert len(all_tokens) == 2

    valid_count = sum(1 for t in all_tokens if t.used_at is None)
    assert valid_count == 1


# ---------------------------------------------------------------------------
# GET /auth/reset-password/verify-token
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_verify_reset_token_valid(client, db):
    """verify-token avec un token valide renvoie valid=True."""
    user = await _make_verified_user(client, db)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    token_obj = await _get_reset_token(db, user.id)
    resp = await client.get(f"/api/v1/auth/reset-password/verify-token?token={token_obj.token}")
    assert resp.status_code == 200
    assert resp.json()["valid"] is True


@pytest.mark.asyncio
async def test_verify_reset_token_invalid(client, db):
    """verify-token avec un token inexistant renvoie 400."""
    resp = await client.get("/api/v1/auth/reset-password/verify-token?token=invalid-token-xyz")
    assert resp.status_code == 400


# ---------------------------------------------------------------------------
# POST /auth/reset-password
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_reset_password_success(client, db):
    """reset-password avec un token valide renvoie un JWT et change le mot de passe."""
    user = await _make_verified_user(client, db)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    token_obj = await _get_reset_token(db, user.id)
    resp = await client.post("/api/v1/auth/reset-password", json={
        "token": token_obj.token,
        "new_password": "nouveauMDP456",
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert "refresh_token" in data


@pytest.mark.asyncio
async def test_reset_password_marks_token_used(client, db):
    """Après reset, le token est marqué used_at."""
    user = await _make_verified_user(client, db)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    token_obj = await _get_reset_token(db, user.id)
    token_id = token_obj.id
    await client.post("/api/v1/auth/reset-password", json={
        "token": token_obj.token,
        "new_password": "nouveauMDP456",
    })

    db.expire_all()
    result = await db.execute(select(PasswordResetToken).where(PasswordResetToken.id == token_id))
    updated = result.scalar_one()
    assert updated.used_at is not None


@pytest.mark.asyncio
async def test_reset_password_used_token_rejected(client, db):
    """Un token déjà utilisé renvoie 400."""
    user = await _make_verified_user(client, db)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    token_obj = await _get_reset_token(db, user.id)
    await client.post("/api/v1/auth/reset-password", json={
        "token": token_obj.token,
        "new_password": "nouveauMDP456",
    })

    resp = await client.post("/api/v1/auth/reset-password", json={
        "token": token_obj.token,
        "new_password": "autreMotDePasse789",
    })
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reset_password_expired_token_rejected(client, db):
    """Un token expiré renvoie 400."""
    user = await _make_verified_user(client, db)

    expired_token = PasswordResetToken(
        user_id=user.id,
        token="expired-token-abc123",
        expires_at=utcnow_naive() - timedelta(hours=1),
    )
    db.add(expired_token)
    await db.commit()

    resp = await client.post("/api/v1/auth/reset-password", json={
        "token": "expired-token-abc123",
        "new_password": "nouveauMDP456",
    })
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reset_password_nonexistent_token_rejected(client, db):
    """Un token inexistant renvoie 400."""
    resp = await client.post("/api/v1/auth/reset-password", json={
        "token": "completely-made-up-token",
        "new_password": "nouveauMDP456",
    })
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_reset_password_policy_enforced(client, db):
    """Nouveau mot de passe sans chiffre → 422."""
    user = await _make_verified_user(client, db)

    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    token_obj = await _get_reset_token(db, user.id)
    resp = await client.post("/api/v1/auth/reset-password", json={
        "token": token_obj.token,
        "new_password": "sansChiffre",
    })
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_old_jwt_invalidated_after_password_reset(client, db):
    """CRITICAL: Un JWT émis avant le reset-password est rejeté sur /auth/me."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
            old_token = await register_and_login(client, REGISTER_PAYLOAD["email"], db=db)

    # Confirm the old token works before reset
    resp = await client.get("/api/v1/auth/me", headers=auth(old_token))
    assert resp.status_code == 200

    # Request password reset
    with patch("app.api.v1.endpoints.auth.send_password_reset_email"):
        await client.post("/api/v1/auth/forgot-password", json={"email": REGISTER_PAYLOAD["email"]})

    result = await db.execute(select(User).where(User.email == REGISTER_PAYLOAD["email"]))
    user = result.scalar_one()
    token_obj = await _get_reset_token(db, user.id)

    await client.post("/api/v1/auth/reset-password", json={
        "token": token_obj.token,
        "new_password": "nouveauMDP456",
    })

    # Old JWT must now be rejected
    resp = await client.get("/api/v1/auth/me", headers=auth(old_token))
    assert resp.status_code == 401
