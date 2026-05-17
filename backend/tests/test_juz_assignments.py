"""Tests pour les sessions de type Coran (juz_assignments)."""
import asyncio

import pytest

from tests.helpers import (
    auth,
    create_community,
    create_quran_session,
    join_community,
    register_and_login,
)


# ---------------------------------------------------------------------------
# Création de session Quran
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_quran_session_creates_juz_rows(client, db):
    """1 khatm = 30 juz_assignments créés."""
    tok = await register_and_login(client, "q_create@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"], khatm_repetitions=1)

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    data = resp.json()
    assert data["session_type"] == "quran"
    assert data["khatm_repetitions"] == 1
    assert data["juz_total"] == 30
    assert data["juz_reserved"] == 0
    assert data["juz_completed"] == 0
    assert len(data["juz_assignments"]) == 30
    # Tous libres au départ
    assert all(j["user_id"] is None for j in data["juz_assignments"])


@pytest.mark.asyncio
async def test_quran_session_multi_khatm(client, db):
    """3 khatm = 90 juz_assignments (30 × 3)."""
    tok = await register_and_login(client, "q_multi@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"], khatm_repetitions=3)

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    data = resp.json()
    assert data["juz_total"] == 90
    assert len(data["juz_assignments"]) == 90
    # Vérifier tous les repetition_index présents (1, 2, 3)
    rep_indexes = {j["repetition_index"] for j in data["juz_assignments"]}
    assert rep_indexes == {1, 2, 3}
    # Vérifier tous les juz 1-30 présents dans chaque khatm
    for rep in (1, 2, 3):
        juz_nums = {j["juz_number"] for j in data["juz_assignments"] if j["repetition_index"] == rep}
        assert juz_nums == set(range(1, 31))


@pytest.mark.asyncio
async def test_quran_session_sorted_by_rep_then_juz(client, db):
    """Les juz doivent être triés par (repetition_index, juz_number)."""
    tok = await register_and_login(client, "q_sort@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"], khatm_repetitions=2)

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assignments = resp.json()["juz_assignments"]
    for i in range(len(assignments) - 1):
        a, b = assignments[i], assignments[i + 1]
        assert (a["repetition_index"], a["juz_number"]) <= (b["repetition_index"], b["juz_number"])


@pytest.mark.asyncio
async def test_quran_khatm_zero_rejected(client, db):
    tok = await register_and_login(client, "q_zero@t.com", db=db)
    comm = await create_community(client, tok)
    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "quran", "title": "Khatm", "khatm_repetitions": 0},
        headers=auth(tok),
    )
    assert resp.status_code == 422


# ---------------------------------------------------------------------------
# Réservation de juz
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_reserve_juz(client, db):
    tok = await register_and_login(client, "q_res@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    juz_ids = [j["id"] for j in resp.json()["juz_assignments"][:3]]

    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": juz_ids},
        headers=auth(tok),
    )
    assert resp.status_code == 200
    reserved = resp.json()
    assert len(reserved) == 3
    assert all(j["user_id"] is not None for j in reserved)

    # Vérifier le compteur dans le détail
    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    data = resp.json()
    assert data["juz_reserved"] == 3
    assert data["my_juz_count"] == 3


@pytest.mark.asyncio
async def test_reserve_already_taken_rejected(client, db):
    """Réserver un juz déjà pris par quelqu'un d'autre : 409."""
    tok_a = await register_and_login(client, "q_tak_a@t.com", db=db)
    tok_b = await register_and_login(client, "q_tak_b@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_quran_session(client, tok_a, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_a))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    # A réserve le juz 1
    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_a),
    )

    # B essaie de prendre le même
    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_b),
    )
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_reserve_invalid_juz_id(client, db):
    """Juz ID inexistant dans la session : 404."""
    tok = await register_and_login(client, "q_bad@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])
    import uuid
    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [str(uuid.uuid4())]},
        headers=auth(tok),
    )
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Libération de juz
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_release_juz(client, db):
    tok = await register_and_login(client, "q_rel@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    juz_ids = [j["id"] for j in resp.json()["juz_assignments"][:2]]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": juz_ids},
        headers=auth(tok),
    )

    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/release",
        json={"juz_ids": juz_ids},
        headers=auth(tok),
    )
    assert resp.status_code == 200
    released = resp.json()
    assert all(j["user_id"] is None for j in released)

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assert resp.json()["juz_reserved"] == 0


@pytest.mark.asyncio
async def test_release_other_user_juz_forbidden(client, db):
    """On ne peut pas libérer le juz d'un autre membre."""
    tok_a = await register_and_login(client, "q_rela@t.com", db=db)
    tok_b = await register_and_login(client, "q_relb@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_quran_session(client, tok_a, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_a))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_a),
    )

    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/release",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_b),
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_release_completed_juz_resets_completion(client, db):
    """Libérer un juz complété le remet à zéro (completed=False, user_id=None)."""
    tok = await register_and_login(client, "q_relc@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )
    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/complete",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )

    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/release",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )
    assert resp.status_code == 200
    released = resp.json()
    assert released[0]["user_id"] is None
    assert released[0]["completed"] is False


# ---------------------------------------------------------------------------
# Complétion de juz
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_complete_juz(client, db):
    tok = await register_and_login(client, "q_comp@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    juz_ids = [j["id"] for j in resp.json()["juz_assignments"][:5]]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": juz_ids},
        headers=auth(tok),
    )
    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/complete",
        json={"juz_ids": juz_ids},
        headers=auth(tok),
    )
    assert resp.status_code == 200
    completed = resp.json()
    assert all(j["completed"] for j in completed)
    assert all(j["completed_at"] is not None for j in completed)

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    data = resp.json()
    assert data["juz_completed"] == 5
    assert data["completion_percentage"] == round(5 / 30 * 100, 1)


@pytest.mark.asyncio
async def test_complete_other_user_juz_forbidden(client, db):
    tok_a = await register_and_login(client, "q_compa@t.com", db=db)
    tok_b = await register_and_login(client, "q_compb@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_quran_session(client, tok_a, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_a))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_a),
    )
    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/complete",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_b),
    )
    assert resp.status_code == 403


# ---------------------------------------------------------------------------
# Endpoints contribution bloqués sur QURAN
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_quran_target_count_update_blocked(client, db):
    """PATCH /sessions/{id} ne doit pas accepter target_count pour une session Quran."""
    tok = await register_and_login(client, "q_upd@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    resp = await client.patch(
        f"/api/v1/sessions/{sess['id']}",
        json={"target_count": 999},
        headers=auth(tok),
    )
    assert resp.status_code == 400
    assert "Coran" in resp.json()["detail"]


# ---------------------------------------------------------------------------
# Cascade : DELETE session supprime les juz_assignments
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_delete_quran_session_cascade(client, db):
    """Supprimer une session Quran supprime aussi ses juz_assignments."""
    tok = await register_and_login(client, "q_del@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"], khatm_repetitions=2)

    # Vérifier 60 juz créés
    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assert resp.json()["juz_total"] == 60

    # Supprimer la session
    await client.delete(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))

    # Session + juz disparus
    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Concurrence : 2 users tentent le même juz simultanément
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
@pytest.mark.xfail(
    reason=(
        "SELECT FOR UPDATE ignoré par SQLite : les deux coroutines peuvent réserver "
        "le même juz. Ce test n'est fiable qu'avec PostgreSQL."
    ),
    strict=False,
)
async def test_concurrent_juz_reserve_conflict(client, db):
    """2 users tentent de réserver le même juz simultanément — 1 doit échouer."""
    tok_admin = await register_and_login(client, "qc_admin@t.com", db=db)
    tok_a = await register_and_login(client, "qc_a@t.com", db=db)
    tok_b = await register_and_login(client, "qc_b@t.com", db=db)
    comm = await create_community(client, tok_admin)
    await join_community(client, tok_a, comm["invitation_code"])
    await join_community(client, tok_b, comm["invitation_code"])

    sess = await create_quran_session(client, tok_admin, comm["id"])
    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_admin))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    async def reserve(tok):
        return await client.post(
            f"/api/v1/sessions/{sess['id']}/juz/reserve",
            json={"juz_ids": [juz_id]},
            headers=auth(tok),
        )

    r_a, r_b = await asyncio.gather(reserve(tok_a), reserve(tok_b))
    statuses = [r_a.status_code, r_b.status_code]
    assert 409 in statuses, f"Les deux ont réussi ({statuses}) — double réservation possible"


# ---------------------------------------------------------------------------
# Décomplétion de juz
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_uncomplete_juz(client, db):
    """Décomplét er un juz réservé et complété → 200, completed=False, user_id inchangé."""
    tok = await register_and_login(client, "q_unc@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )
    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/complete",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )

    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/uncomplete",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )
    assert resp.status_code == 200
    result = resp.json()
    assert len(result) == 1
    assert result[0]["completed"] is False
    assert result[0]["completed_at"] is None
    assert result[0]["user_id"] is not None  # toujours réservé

    # Vérifier le compteur via le détail
    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    data = resp.json()
    assert data["juz_completed"] == 0
    assert data["juz_reserved"] == 1


@pytest.mark.asyncio
async def test_uncomplete_other_user_juz_forbidden(client, db):
    """Décomplét er le juz d'un autre → 403."""
    tok_a = await register_and_login(client, "q_unca@t.com", db=db)
    tok_b = await register_and_login(client, "q_uncb@t.com", db=db)
    comm = await create_community(client, tok_a)
    await join_community(client, tok_b, comm["invitation_code"])
    sess = await create_quran_session(client, tok_a, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok_a))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_a),
    )
    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/complete",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_a),
    )

    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/uncomplete",
        json={"juz_ids": [juz_id]},
        headers=auth(tok_b),
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_uncomplete_non_completed_juz_rejected(client, db):
    """Décomplét er un juz non complété → 400."""
    tok = await register_and_login(client, "q_unc_nc@t.com", db=db)
    comm = await create_community(client, tok)
    sess = await create_quran_session(client, tok, comm["id"])

    resp = await client.get(f"/api/v1/sessions/{sess['id']}", headers=auth(tok))
    juz_id = resp.json()["juz_assignments"][0]["id"]

    await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/reserve",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )

    # Juz réservé mais pas complété
    resp = await client.post(
        f"/api/v1/sessions/{sess['id']}/juz/uncomplete",
        json={"juz_ids": [juz_id]},
        headers=auth(tok),
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_uncomplete_on_non_quran_session_rejected(client, db):
    """Uncomplete sur session non-Quran → 400."""
    tok = await register_and_login(client, "q_unc_nq@t.com", db=db)
    comm = await create_community(client, tok)
    # Créer une session Wird
    import uuid as _uuid
    resp = await client.post(
        f"/api/v1/communities/{comm['id']}/sessions",
        json={"session_type": "wird", "title": "Wird test", "content_name": "Subhana Llah", "target_count": 100},
        headers=auth(tok),
    )
    sess_id = resp.json()["id"]

    resp = await client.post(
        f"/api/v1/sessions/{sess_id}/juz/uncomplete",
        json={"juz_ids": [str(_uuid.uuid4())]},
        headers=auth(tok),
    )
    assert resp.status_code == 400

