from httpx import AsyncClient


async def register_and_login(client: AsyncClient, email: str, nom: str = "") -> str:
    nom = nom or email.split("@")[0].capitalize()
    await client.post("/api/v1/auth/register", json={
        "email": email,
        "nom_complet": nom,
        "mot_de_passe": "motdepasse123",
    })
    resp = await client.post("/api/v1/auth/login", json={
        "email": email,
        "mot_de_passe": "motdepasse123",
    })
    return resp.json()["access_token"]


def auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


async def create_community(client: AsyncClient, token: str, nom: str = "Test Community") -> dict:
    resp = await client.post("/api/v1/communities", json={"nom": nom}, headers=auth(token))
    assert resp.status_code == 201, resp.text
    return resp.json()


async def join_community(client: AsyncClient, token: str, code: str) -> dict:
    resp = await client.post("/api/v1/communities/join", json={"code_invitation": code}, headers=auth(token))
    assert resp.status_code == 200, resp.text
    return resp.json()


async def create_session(
    client: AsyncClient,
    token: str,
    community_id: str,
    objectif_total: int = 1000,
    **kwargs,
) -> dict:
    data = {
        "titre": "Session test",
        "type_priere": "Salatu alan-nabi",
        "objectif_total": objectif_total,
        **kwargs,
    }
    resp = await client.post(
        f"/api/v1/communities/{community_id}/sessions",
        json=data,
        headers=auth(token),
    )
    assert resp.status_code == 201, resp.text
    return resp.json()
