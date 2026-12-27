from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("DCC_DATA_DIR", str(tmp_path))

    # Reload config/database/main against isolated temporary SQLite DB
    import importlib
    import app.config as cfg
    import app.database as db_mod
    import app.models as models_mod
    import app.services.campaign_service as svc_mod
    import app.main as main_mod

    importlib.reload(cfg)
    importlib.reload(db_mod)
    importlib.reload(models_mod)
    importlib.reload(svc_mod)
    importlib.reload(main_mod)

    with TestClient(main_mod.app) as test_client:
        yield test_client


def test_health(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "app": "dcc-unstoppable-tracker"}


def test_create_and_default_sheet_structure(client: TestClient) -> None:
    resp = client.post(
        "/api/campaigns",
        json={
            "party_name": "Royal Court of Princess Donut",
            "difficulty": "Hard",
            "player_count": 2,
            "player1_crawler": "Carl",
            "player2_crawler": "Princess Donut",
        },
    )
    assert resp.status_code == 201
    data = resp.json()

    assert data["party_name"] == "Royal Court of Princess Donut"
    assert data["difficulty"] == "Hard"
    assert data["player_count"] == 2
    assert data["xp"] == 0
    assert len(data["floors"]) == 9
    assert [f["floor"] for f in data["floors"]] == list(range(1, 10))
    assert len(data["players"]) == 2
    assert data["players"][0]["crawler"] == "Carl"
    assert data["players"][1]["crawler"] == "Princess Donut"

    # Verify exact 14 default deck rows matching Side A sheet
    deck_p1 = data["players"][0]["deck"]
    assert len(deck_p1) == 14
    assert [c["default_label"] for c in deck_p1] == [
        "Strike",
        "Strike",
        "Strike",
        "Strike",
        "Strike",
        "Strike",
        "New Achievement!",
        "Rest",
        "Character Card A",
        "Character Card B",
        "Character Card C",
        "???",
        "???",
        "???",
    ]

    # Verify Side B benefit circle structure
    benefits = data["benefits"]
    assert benefits["eliminate_starting"] == {"p1": [False], "p2": [False]}
    assert benefits["master_level_1"] == {"p1": [False], "p2": [False]}
    assert benefits["master_level_2"] == {"p1": [False], "p2": [False]}
    assert benefits["starting_hand_check"] == {"p1": [False, False], "p2": [False, False]}
    assert benefits["upgrade_purchases"] == []


def test_update_scoring_benefits_and_persistence(client: TestClient) -> None:
    created = client.post(
        "/api/campaigns",
        json={"party_name": "Meadow Lark", "player1_crawler": "Imani"},
    ).json()
    cid = created["id"]

    # Fill Floor 1 & 2 scores, defeats, deck updates, benefits, and achievements
    created["xp"] = 12
    created["floors"][0]["score"] = 25
    created["floors"][0]["defeats"] = 1
    created["floors"][1]["score"] = 31
    created["floors"][1]["defeats"] = 2

    created["players"][0]["race"] = "Primal"
    created["players"][0]["crawler_class"] = "Compensated Anarchist"
    created["players"][0]["starting_health"] = "18"
    created["players"][0]["starting_mana"] = "6"
    created["players"][0]["starting_gold"] = "10"
    created["players"][0]["deck"][0]["eliminated"] = True
    created["players"][0]["deck"][6]["checked"] = True
    created["players"][0]["deck"][6]["upgrades"] = "+2 Attack"
    created["players"][0]["signature_card_l1"] = "Carl's Jug O' Boom"

    created["benefits"]["eliminate_starting"]["p1"] = [True]
    created["benefits"]["starting_hand_check"]["p1"] = [True, False]
    created["benefits"]["upgrade_purchases"] = [
        {
            "id": "upg_1",
            "player_slot": 1,
            "tier": "basic",
            "card_id": created["players"][0]["deck"][6]["id"],
            "card_label": "New Achievement!",
            "upgrade_name": "+2 Attack",
            "upgrade_cost_x": 3,
            "xp_spent": 4,
            "floor": 2,
            "created_at": "2026-12-27T19:00:00+00:00",
        }
    ]

    created["achievements"] = [
        {
            "id": "ach_1",
            "title": "New Achievement! Squished a Goblin",
            "xp": 3,
            "floor": 1,
            "player": "p1",
            "notes": "Barefoot crit",
            "created_at": "2026-12-27T19:00:00+00:00",
        },
        {
            "id": "ach_2",
            "title": "Survived Floor 2 Boss",
            "xp": 5,
            "floor": 2,
            "player": "party",
            "notes": "",
            "created_at": "2026-12-27T19:05:00+00:00",
        },
    ]

    put_resp = client.put(f"/api/campaigns/{cid}", json=created)
    assert put_resp.status_code == 200
    updated = put_resp.json()

    # Score math: (25 + 31) + (-3 * (1 + 2)) + (3 + 5) = 56 - 9 + 8 = 55
    summary = updated["summary"]
    assert summary["floors_completed"] == 2
    assert summary["current_floor"] == 3
    assert summary["total_floor_score"] == 56
    assert summary["total_defeats"] == 3
    assert summary["defeat_penalty"] == -9
    assert summary["achievement_count"] == 2
    assert summary["total_achievement_xp"] == 8
    assert summary["campaign_score"] == 55
    assert summary["total_benefits_purchased"] == 3  # 2 circles + 1 upgrade purchase

    # Re-fetch from DB to verify persistence
    fetched = client.get(f"/api/campaigns/{cid}").json()
    assert fetched["summary"]["campaign_score"] == 55
    assert fetched["players"][0]["deck"][0]["eliminated"] is True
    assert fetched["players"][0]["signature_card_l1"] == "Carl's Jug O' Boom"


def test_duplicate_export_import_and_delete(client: TestClient) -> None:
    created = client.post("/api/campaigns", json={"party_name": "Solo Carl", "player_count": 1}).json()
    cid = created["id"]

    # Duplicate
    dup_resp = client.post(f"/api/campaigns/{cid}/duplicate")
    assert dup_resp.status_code == 201
    dup = dup_resp.json()
    assert dup["id"] != cid
    assert dup["party_name"] == "Solo Carl (Copy)"
    assert dup["player_count"] == 1

    # Export & Import
    export_resp = client.get(f"/api/campaigns/{cid}/export")
    assert export_resp.status_code == 200
    envelope = export_resp.json()
    assert envelope["schema_version"] == 1
    assert envelope["app"] == "dcc-unstoppable-tracker"

    envelope["campaign"]["party_name"] = "Imported Crawl"
    import_resp = client.post("/api/campaigns/import", json=envelope)
    assert import_resp.status_code == 201
    imported = import_resp.json()
    assert imported["party_name"] == "Imported Crawl"

    # List should have 3 campaigns
    listed = client.get("/api/campaigns").json()
    assert len(listed) == 3

    # Delete original
    del_resp = client.delete(f"/api/campaigns/{cid}")
    assert del_resp.status_code == 200
    assert del_resp.json() == {"deleted": True}
    assert client.get(f"/api/campaigns/{cid}").status_code == 404


def test_player_names_persist_as_default_preferences(client: TestClient) -> None:
    # Initially empty
    prefs0 = client.get("/api/preferences").json()
    assert prefs0 == {"last_player1_name": "", "last_player2_name": ""}

    # Creating a campaign with player names remembers them
    first = client.post(
        "/api/campaigns",
        json={
            "party_name": "First Crawl",
            "player_count": 2,
            "player1_name": "Mike",
            "player2_name": "Sarah",
            "player1_crawler": "Carl",
            "player2_crawler": "Princess Donut",
        },
    ).json()
    assert first["players"][0]["player_name"] == "Mike"
    assert first["players"][1]["player_name"] == "Sarah"

    prefs1 = client.get("/api/preferences").json()
    assert prefs1 == {"last_player1_name": "Mike", "last_player2_name": "Sarah"}

    # Updating player name on the sheet updates remembered defaults
    first["players"][1]["player_name"] = "Alex"
    client.put(f"/api/campaigns/{first['id']}", json=first)
    prefs2 = client.get("/api/preferences").json()
    assert prefs2 == {"last_player1_name": "Mike", "last_player2_name": "Alex"}

    # Next campaign without explicit player names defaults to last used names
    second = client.post(
        "/api/campaigns",
        json={
            "party_name": "Second Crawl",
            "player_count": 2,
            "player1_crawler": "Katia",
            "player2_crawler": "Prepotente",
        },
    ).json()
    assert second["players"][0]["player_name"] == "Mike"
    assert second["players"][1]["player_name"] == "Alex"

    # Clearing a name on a sheet does not erase remembered preference
    second["players"][0]["player_name"] = ""
    client.put(f"/api/campaigns/{second['id']}", json=second)
    prefs3 = client.get("/api/preferences").json()
    assert prefs3 == {"last_player1_name": "Mike", "last_player2_name": "Alex"}
