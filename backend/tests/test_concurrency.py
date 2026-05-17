"""
Test de concurrence sur POST /sessions/{id}/reserve.

Note : SELECT FOR UPDATE est silencieusement ignoré par SQLite (aiosqlite).
Avec StaticPool (une connexion), les requêtes sont de fait sérialisées au niveau
de la connexion DB, donc ce test valide la logique métier mais PAS l'isolation
transactionnelle réelle. Pour tester les verrous en conditions réelles, utiliser
PostgreSQL avec plusieurs connexions parallèles.
"""
import asyncio

import pytest

from tests.helpers import auth, create_community, create_session, join_community, register_and_login


@pytest.mark.asyncio
@pytest.mark.xfail(
    reason=(
        "SELECT FOR UPDATE est ignoré par SQLite : deux coroutines lisent le total=0 "
        "avant que l'une commite, les deux réservent 700. "
        "Ce test ne passe qu'avec PostgreSQL (verrou ligne réel)."
    ),
    strict=False,
)
async def test_concurrent_reserve_does_not_exceed_objectif(client, db):
    tok_admin = await register_and_login(client, "conc_admin@t.com", db=db)
    tok_a = await register_and_login(client, "conc_a@t.com", db=db)
    tok_b = await register_and_login(client, "conc_b@t.com", db=db)

    comm = await create_community(client, tok_admin)
    await join_community(client, tok_a, comm["invitation_code"])
    await join_community(client, tok_b, comm["invitation_code"])

    sess = await create_session(client, tok_admin, comm["id"], target_count=1000)
    sid = sess["id"]

    # A et B réclament chacun 700 → ensemble 1400 > 1000
    async def reserve(tok, montant):
        return await client.post(
            f"/api/v1/sessions/{sid}/reserve",
            json={"count": montant},
            headers=auth(tok),
        )

    r_a, r_b = await asyncio.gather(reserve(tok_a, 700), reserve(tok_b, 700))

    statuses = [r_a.status_code, r_b.status_code]
    # Au moins l'un doit avoir échoué avec 400
    assert 400 in statuses, f"Les deux ont réussi ({statuses}) — sur-réservation possible"

    # La somme finale ne doit jamais dépasser l'objectif
    resp = await client.get(f"/api/v1/sessions/{sid}", headers=auth(tok_admin))
    total = resp.json()["total_pledged"]
    assert total <= 1000, f"Sur-réservation détectée : {total} > 1000"


@pytest.mark.asyncio
async def test_concurrent_reserve_exact_fill(client, db):
    """Deux réservations qui s'additionnent exactement à l'objectif doivent toutes réussir."""
    tok_admin = await register_and_login(client, "conc2_admin@t.com", db=db)
    tok_a = await register_and_login(client, "conc2_a@t.com", db=db)
    tok_b = await register_and_login(client, "conc2_b@t.com", db=db)

    comm = await create_community(client, tok_admin)
    await join_community(client, tok_a, comm["invitation_code"])
    await join_community(client, tok_b, comm["invitation_code"])

    sess = await create_session(client, tok_admin, comm["id"], target_count=1000)
    sid = sess["id"]

    async def reserve(tok, montant):
        return await client.post(
            f"/api/v1/sessions/{sid}/reserve",
            json={"count": montant},
            headers=auth(tok),
        )

    r_a, r_b = await asyncio.gather(reserve(tok_a, 500), reserve(tok_b, 500))

    assert r_a.status_code == 200 and r_b.status_code == 200

    resp = await client.get(f"/api/v1/sessions/{sid}", headers=auth(tok_admin))
    assert resp.json()["total_pledged"] == 1000

