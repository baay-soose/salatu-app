from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from httpx import AsyncClient

from app.models.user import User


async def register_and_login(
    client: AsyncClient,
    email: str,
    name: str = "",
    db: AsyncSession | None = None,
) -> str:
    name = name or email.split("@")[0].capitalize()
    await client.post("/api/v1/auth/register", json={
        "email": email,
        "full_name": name,
        "password": "motdepasse123",
    })

    if db is not None:
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if user:
            user.email_verified = True
            await db.commit()

    resp = await client.post("/api/v1/auth/login", json={
        "email": email,
        "password": "motdepasse123",
    })
    return resp.json()["access_token"]


def auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


async def create_community(client: AsyncClient, token: str, name: str = "Test Community") -> dict:
    resp = await client.post("/api/v1/communities", json={"name": name}, headers=auth(token))
    assert resp.status_code == 201, resp.text
    return resp.json()


async def join_community(client: AsyncClient, token: str, code: str) -> dict:
    resp = await client.post("/api/v1/communities/join", json={"invitation_code": code}, headers=auth(token))
    assert resp.status_code == 200, resp.text
    return resp.json()


async def create_session(
    client: AsyncClient,
    token: str,
    community_id: str,
    target_count: int = 1000,
    **kwargs,
) -> dict:
    data = {
        "session_type": "wird",
        "title": "Session test",
        "content_name": "La ilaha illa Llah",
        "target_count": target_count,
        **kwargs,
    }
    resp = await client.post(
        f"/api/v1/communities/{community_id}/sessions",
        json=data,
        headers=auth(token),
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


async def create_quran_session(
    client: AsyncClient,
    token: str,
    community_id: str,
    khatm_repetitions: int = 1,
    **kwargs,
) -> dict:
    data = {
        "session_type": "quran",
        "title": kwargs.pop("title", "Khatm Coran"),
        "khatm_repetitions": khatm_repetitions,
        **kwargs,
    }
    resp = await client.post(
        f"/api/v1/communities/{community_id}/sessions",
        json=data,
        headers=auth(token),
    )
    assert resp.status_code == 201, resp.text
    return resp.json()
