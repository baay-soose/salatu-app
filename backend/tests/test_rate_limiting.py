"""Tests pour le rate limiting des endpoints auth (Session 16)."""
import pytest
from httpx import AsyncClient

from app.core.rate_limit import limiter, reset_limits


@pytest.fixture
def enable_rate_limiting():
    """Re-enable rate limiting and reset counters for these specific tests."""
    limiter.enabled = True
    reset_limits()
    yield
    limiter.enabled = False
    reset_limits()


# ---------------------------------------------------------------------------
# POST /auth/register — 3/hour
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_register_rate_limit(client: AsyncClient, enable_rate_limiting):
    """3 inscriptions acceptées, la 4e bloquée avec 429."""
    for i in range(3):
        resp = await client.post("/api/v1/auth/register", json={
            "email": f"rl_reg_{i}@test.com",
            "full_name": f"User {i}",
            "password": "motdepasse123",
        })
        assert resp.status_code in (201, 400)

    resp = await client.post("/api/v1/auth/register", json={
        "email": "rl_reg_4@test.com",
        "full_name": "User 4",
        "password": "motdepasse123",
    })
    assert resp.status_code == 429
    assert "RATE_LIMIT_EXCEEDED" in resp.text


# ---------------------------------------------------------------------------
# POST /auth/login — 10/15 minutes
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_login_rate_limit(client: AsyncClient, enable_rate_limiting):
    """10 tentatives de login acceptées, la 11e bloquée avec 429."""
    for _ in range(10):
        await client.post("/api/v1/auth/login", json={
            "email": "nobody@test.com",
            "password": "wrong",
        })

    resp = await client.post("/api/v1/auth/login", json={
        "email": "nobody@test.com",
        "password": "wrong",
    })
    assert resp.status_code == 429


# ---------------------------------------------------------------------------
# POST /auth/forgot-password — 3/hour
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_forgot_password_rate_limit(client: AsyncClient, enable_rate_limiting):
    """3 demandes accepted, la 4e bloquée."""
    for _ in range(3):
        resp = await client.post("/api/v1/auth/forgot-password", json={
            "email": "target@test.com",
        })
        assert resp.status_code == 200

    resp = await client.post("/api/v1/auth/forgot-password", json={
        "email": "target@test.com",
    })
    assert resp.status_code == 429


# ---------------------------------------------------------------------------
# POST /auth/resend-verification — 3/hour
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_resend_verification_rate_limit(client: AsyncClient, enable_rate_limiting):
    """3 renvois acceptés, le 4e bloqué."""
    for _ in range(3):
        resp = await client.post("/api/v1/auth/resend-verification", json={
            "email": "target@test.com",
        })
        assert resp.status_code == 200

    resp = await client.post("/api/v1/auth/resend-verification", json={
        "email": "target@test.com",
    })
    assert resp.status_code == 429


# ---------------------------------------------------------------------------
# POST /auth/reset-password — 5/hour
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_reset_password_rate_limit(client: AsyncClient, enable_rate_limiting):
    """5 tentatives acceptées, la 6e bloquée."""
    for _ in range(5):
        await client.post("/api/v1/auth/reset-password", json={
            "token": "fake-token",
            "new_password": "nouveauMDP456",
        })

    resp = await client.post("/api/v1/auth/reset-password", json={
        "token": "fake-token",
        "new_password": "nouveauMDP456",
    })
    assert resp.status_code == 429


# ---------------------------------------------------------------------------
# Format de la réponse 429
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_rate_limit_response_format(client: AsyncClient, enable_rate_limiting):
    """La réponse 429 contient le bon format JSON et le header Retry-After."""
    for _ in range(11):
        await client.post("/api/v1/auth/login", json={
            "email": "nobody@test.com",
            "password": "wrong",
        })

    resp = await client.post("/api/v1/auth/login", json={
        "email": "nobody@test.com",
        "password": "wrong",
    })

    assert resp.status_code == 429
    data = resp.json()
    assert data["detail"]["code"] == "RATE_LIMIT_EXCEEDED"
    assert "retry_after_seconds" in data["detail"]
    assert "Retry-After" in resp.headers
