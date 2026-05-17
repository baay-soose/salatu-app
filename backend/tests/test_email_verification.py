"""Tests pour le flow email verification (Session 14)."""
import pytest
from sqlalchemy import select
from unittest.mock import patch

from app.models.email_verification_token import EmailVerificationToken
from app.models.user import User
from tests.helpers import auth


REGISTER_PAYLOAD = {
    "email": "ev_user@t.com",
    "full_name": "Test User",
    "password": "motdepasse123",
}


async def _get_token(db, email: str) -> str:
    result = await db.execute(
        select(EmailVerificationToken)
        .join(User, EmailVerificationToken.user_id == User.id)
        .where(User.email == email)
        .order_by(EmailVerificationToken.created_at.desc())
    )
    tok = result.scalars().first()
    assert tok is not None
    return tok.token


# ---------------------------------------------------------------------------
# POST /auth/register
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_register_returns_user_read_not_token(client, db):
    """register renvoie UserRead (pas de JWT) et email_verified=False."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        resp = await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    assert resp.status_code == 201
    data = resp.json()
    assert data["email"] == REGISTER_PAYLOAD["email"]
    assert data["email_verified"] is False
    assert "access_token" not in data


@pytest.mark.asyncio
async def test_register_creates_verification_token(client, db):
    """register crée bien un token en base."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    token = await _get_token(db, REGISTER_PAYLOAD["email"])
    assert len(token) > 10


@pytest.mark.asyncio
async def test_password_policy_no_digit(client, db):
    """Mot de passe sans chiffre → 422."""
    resp = await client.post("/api/v1/auth/register", json={
        **REGISTER_PAYLOAD,
        "password": "motdepasse",
    })
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_password_policy_no_letter(client, db):
    """Mot de passe sans lettre → 422."""
    resp = await client.post("/api/v1/auth/register", json={
        **REGISTER_PAYLOAD,
        "password": "12345678",
    })
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_password_policy_too_short(client, db):
    """Mot de passe trop court → 422."""
    resp = await client.post("/api/v1/auth/register", json={
        **REGISTER_PAYLOAD,
        "password": "abc123",
    })
    assert resp.status_code == 422


# ---------------------------------------------------------------------------
# POST /auth/login
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_login_blocked_without_verification(client, db):
    """Login bloqué si email non vérifié → 403 avec code EMAIL_NOT_VERIFIED."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    resp = await client.post("/api/v1/auth/login", json={
        "email": REGISTER_PAYLOAD["email"],
        "password": REGISTER_PAYLOAD["password"],
    })
    assert resp.status_code == 403
    detail = resp.json()["detail"]
    assert detail["code"] == "EMAIL_NOT_VERIFIED"
    assert detail["email"] == REGISTER_PAYLOAD["email"]


# ---------------------------------------------------------------------------
# POST /auth/verify-email
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_verify_email_returns_token(client, db):
    """verify-email avec un token valide renvoie un JWT."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    token = await _get_token(db, REGISTER_PAYLOAD["email"])
    resp = await client.post(f"/api/v1/auth/verify-email?token={token}")
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert "refresh_token" in data


@pytest.mark.asyncio
async def test_verify_email_marks_user_verified(client, db):
    """Après verify-email, l'utilisateur a email_verified=True."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    token = await _get_token(db, REGISTER_PAYLOAD["email"])
    await client.post(f"/api/v1/auth/verify-email?token={token}")

    db.expire_all()
    result = await db.execute(select(User).where(User.email == REGISTER_PAYLOAD["email"]))
    user = result.scalar_one()
    assert user.email_verified is True
    assert user.email_verified_at is not None


@pytest.mark.asyncio
async def test_verify_email_token_used_twice_idempotent(client, db):
    """Un token déjà utilisé renvoie 200 si l'utilisateur est vérifié (idempotent)."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    token = await _get_token(db, REGISTER_PAYLOAD["email"])
    await client.post(f"/api/v1/auth/verify-email?token={token}")

    resp = await client.post(f"/api/v1/auth/verify-email?token={token}")
    assert resp.status_code == 200
    assert "access_token" in resp.json()


@pytest.mark.asyncio
async def test_verify_email_invalid_token_rejected(client, db):
    """Un token inexistant renvoie 400."""
    resp = await client.post("/api/v1/auth/verify-email?token=completely-invalid-token")
    assert resp.status_code == 400


# ---------------------------------------------------------------------------
# POST /auth/resend-verification
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_resend_verification_always_200(client, db):
    """resend-verification renvoie toujours 200 même si l'email n'existe pas (anti-énumération)."""
    resp = await client.post("/api/v1/auth/resend-verification", json={
        "email": "nonexistent@t.com",
    })
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_resend_verification_creates_new_token(client, db):
    """resend-verification crée un nouveau token en base (2 tokens au total)."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/resend-verification", json={
            "email": REGISTER_PAYLOAD["email"],
        })

    db.expire_all()
    result = await db.execute(
        select(EmailVerificationToken)
        .join(User, EmailVerificationToken.user_id == User.id)
        .where(User.email == REGISTER_PAYLOAD["email"])
    )
    tokens = result.scalars().all()
    assert len(tokens) == 2


@pytest.mark.asyncio
async def test_login_works_after_verification(client, db):
    """Après vérification de l'email, le login retourne un JWT."""
    with patch("app.api.v1.endpoints.auth.send_verification_email"):
        await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)

    token = await _get_token(db, REGISTER_PAYLOAD["email"])
    await client.post(f"/api/v1/auth/verify-email?token={token}")

    resp = await client.post("/api/v1/auth/login", json={
        "email": REGISTER_PAYLOAD["email"],
        "password": REGISTER_PAYLOAD["password"],
    })
    assert resp.status_code == 200
    assert "access_token" in resp.json()
