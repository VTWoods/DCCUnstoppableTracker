from __future__ import annotations

import json
from datetime import datetime, timezone

from sqlalchemy import desc
from sqlalchemy.orm import Session

from ..models import AppPreferences, Campaign
from ..schemas import (
    AchievementEntry,
    BenefitsSheet,
    CampaignComputedSummary,
    CampaignCreate,
    CampaignDetailResponse,
    CampaignExportEnvelope,
    CampaignSummaryResponse,
    CampaignUpdate,
    FloorRecord,
    PlayerSheet,
    PreferencesResponse,
    PreferencesUpdate,
    default_benefits,
    default_floors,
    default_players,
)


def _dump_list(models: list) -> str:
    return json.dumps([m.model_dump(mode="json") for m in models], separators=(",", ":"))


def _dump_obj(model) -> str:
    return json.dumps(model.model_dump(mode="json"), separators=(",", ":"))


def _parse_floors(raw: str) -> list[FloorRecord]:
    items = [FloorRecord.model_validate(item) for item in json.loads(raw)]
    by_num = {f.floor: f for f in items}
    return [by_num.get(n, FloorRecord(floor=n, score=None, defeats=0)) for n in range(1, 10)]


def _parse_players(raw: str) -> list[PlayerSheet]:
    items = [PlayerSheet.model_validate(item) for item in json.loads(raw)]
    by_slot = {p.slot: p for p in items}
    defaults = default_players()
    return [by_slot.get(1, defaults[0]), by_slot.get(2, defaults[1])]


def _parse_benefits(raw: str) -> BenefitsSheet:
    return BenefitsSheet.model_validate(json.loads(raw))


def _parse_achievements(raw: str) -> list[AchievementEntry]:
    return [AchievementEntry.model_validate(item) for item in json.loads(raw)]


def compute_summary(
    floors: list[FloorRecord],
    benefits: BenefitsSheet,
    achievements: list[AchievementEntry],
) -> CampaignComputedSummary:
    completed_floors = [f.floor for f in floors if f.score is not None]
    floors_completed = len(completed_floors)
    current_floor = min(9, max(completed_floors) + 1) if completed_floors else 1

    total_floor_score = sum(f.score for f in floors if f.score is not None)
    total_defeats = sum(f.defeats for f in floors)
    defeat_penalty = total_defeats * -3

    achievement_count = len(achievements)
    total_achievement_xp = sum(a.xp for a in achievements if a.xp is not None)
    campaign_score = total_floor_score + defeat_penalty + total_achievement_xp

    circle_count = (
        sum(benefits.eliminate_starting.p1)
        + sum(benefits.eliminate_starting.p2)
        + sum(benefits.master_level_1.p1)
        + sum(benefits.master_level_1.p2)
        + sum(benefits.master_level_2.p1)
        + sum(benefits.master_level_2.p2)
        + sum(benefits.starting_hand_check.p1)
        + sum(benefits.starting_hand_check.p2)
    )
    total_benefits_purchased = circle_count + len(benefits.upgrade_purchases)

    return CampaignComputedSummary(
        floors_completed=floors_completed,
        current_floor=current_floor,
        total_floor_score=total_floor_score,
        total_defeats=total_defeats,
        defeat_penalty=defeat_penalty,
        achievement_count=achievement_count,
        total_achievement_xp=total_achievement_xp,
        campaign_score=campaign_score,
        total_benefits_purchased=total_benefits_purchased,
    )


def serialize_detail(row: Campaign) -> CampaignDetailResponse:
    floors = _parse_floors(row.floors_json)
    players = _parse_players(row.players_json)
    benefits = _parse_benefits(row.benefits_json)
    achievements = _parse_achievements(row.achievements_json)
    summary = compute_summary(floors, benefits, achievements)
    player_count = 1 if row.player_count == 1 else 2

    return CampaignDetailResponse(
        id=row.id,
        party_name=row.party_name,
        difficulty=row.difficulty,
        player_count=player_count,
        xp=row.xp,
        smart_assist=row.smart_assist,
        notes=row.notes,
        floors=floors,
        players=players,
        benefits=benefits,
        achievements=achievements,
        summary=summary,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def get_or_create_preferences(db: Session) -> AppPreferences:
    prefs = db.get(AppPreferences, 1)
    if prefs is None:
        prefs = AppPreferences(
            id=1,
            last_player1_name="",
            last_player2_name="",
            updated_at=datetime.now(timezone.utc),
        )
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
    return prefs


def get_preferences(db: Session) -> PreferencesResponse:
    prefs = get_or_create_preferences(db)
    return PreferencesResponse(
        last_player1_name=prefs.last_player1_name,
        last_player2_name=prefs.last_player2_name,
    )


def update_preferences(db: Session, payload: PreferencesUpdate) -> PreferencesResponse:
    prefs = get_or_create_preferences(db)
    if payload.last_player1_name is not None:
        prefs.last_player1_name = payload.last_player1_name.strip()
    if payload.last_player2_name is not None:
        prefs.last_player2_name = payload.last_player2_name.strip()
    prefs.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(prefs)
    return PreferencesResponse(
        last_player1_name=prefs.last_player1_name,
        last_player2_name=prefs.last_player2_name,
    )


def _remember_player_names(db: Session, player1_name: str, player2_name: str) -> None:
    p1 = player1_name.strip()
    p2 = player2_name.strip()
    if not p1 and not p2:
        return
    prefs = get_or_create_preferences(db)
    changed = False
    if p1 and prefs.last_player1_name != p1:
        prefs.last_player1_name = p1
        changed = True
    if p2 and prefs.last_player2_name != p2:
        prefs.last_player2_name = p2
        changed = True
    if changed:
        prefs.updated_at = datetime.now(timezone.utc)


def serialize_summary(row: Campaign) -> CampaignSummaryResponse:
    floors = _parse_floors(row.floors_json)
    players = _parse_players(row.players_json)
    benefits = _parse_benefits(row.benefits_json)
    achievements = _parse_achievements(row.achievements_json)
    summary = compute_summary(floors, benefits, achievements)
    player_count = 1 if row.player_count == 1 else 2

    return CampaignSummaryResponse(
        id=row.id,
        party_name=row.party_name,
        difficulty=row.difficulty,
        player_count=player_count,
        xp=row.xp,
        player1_name=players[0].player_name,
        player2_name=players[1].player_name,
        player1_crawler=players[0].crawler,
        player2_crawler=players[1].crawler,
        summary=summary,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def list_campaigns(db: Session) -> list[CampaignSummaryResponse]:
    rows = db.query(Campaign).order_by(desc(Campaign.updated_at), desc(Campaign.id)).all()
    return [serialize_summary(row) for row in rows]


def get_campaign(db: Session, campaign_id: int) -> CampaignDetailResponse | None:
    row = db.get(Campaign, campaign_id)
    if row is None:
        return None
    return serialize_detail(row)


def create_campaign(db: Session, payload: CampaignCreate) -> CampaignDetailResponse:
    now = datetime.now(timezone.utc)
    prefs = get_or_create_preferences(db)
    resolved_p1_name = (
        prefs.last_player1_name if payload.player1_name is None else payload.player1_name.strip()
    )
    resolved_p2_name = (
        prefs.last_player2_name if payload.player2_name is None else payload.player2_name.strip()
    )

    floors = default_floors()
    players = default_players(
        player1_crawler=payload.player1_crawler,
        player2_crawler=payload.player2_crawler,
        player1_name=resolved_p1_name,
        player2_name=resolved_p2_name if payload.player_count == 2 else "",
    )
    benefits = default_benefits()
    achievements: list[AchievementEntry] = []

    row = Campaign(
        party_name=payload.party_name.strip(),
        difficulty=payload.difficulty.strip(),
        player_count=payload.player_count,
        xp=0,
        smart_assist=payload.smart_assist,
        notes=payload.notes,
        floors_json=_dump_list(floors),
        players_json=_dump_list(players),
        benefits_json=_dump_obj(benefits),
        achievements_json=_dump_list(achievements),
        created_at=now,
        updated_at=now,
    )
    db.add(row)
    _remember_player_names(db, players[0].player_name, players[1].player_name)
    db.commit()
    db.refresh(row)
    return serialize_detail(row)


def update_campaign(
    db: Session,
    campaign_id: int,
    payload: CampaignUpdate,
) -> CampaignDetailResponse | None:
    row = db.get(Campaign, campaign_id)
    if row is None:
        return None

    row.party_name = payload.party_name.strip()
    row.difficulty = payload.difficulty.strip()
    row.player_count = payload.player_count
    row.xp = payload.xp
    row.smart_assist = payload.smart_assist
    row.notes = payload.notes
    row.floors_json = _dump_list(payload.floors)
    row.players_json = _dump_list(payload.players)
    row.benefits_json = _dump_obj(payload.benefits)
    row.achievements_json = _dump_list(payload.achievements)
    row.updated_at = datetime.now(timezone.utc)

    _remember_player_names(db, payload.players[0].player_name, payload.players[1].player_name)
    db.commit()
    db.refresh(row)
    return serialize_detail(row)


def duplicate_campaign(db: Session, campaign_id: int) -> CampaignDetailResponse | None:
    src = db.get(Campaign, campaign_id)
    if src is None:
        return None

    now = datetime.now(timezone.utc)
    copy_name = f"{src.party_name} (Copy)"
    if len(copy_name) > 200:
        copy_name = copy_name[:200]

    row = Campaign(
        party_name=copy_name,
        difficulty=src.difficulty,
        player_count=src.player_count,
        xp=src.xp,
        smart_assist=src.smart_assist,
        notes=src.notes,
        floors_json=src.floors_json,
        players_json=src.players_json,
        benefits_json=src.benefits_json,
        achievements_json=src.achievements_json,
        created_at=now,
        updated_at=now,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return serialize_detail(row)


def delete_campaign(db: Session, campaign_id: int) -> bool:
    row = db.get(Campaign, campaign_id)
    if row is None:
        return False
    db.delete(row)
    db.commit()
    return True


def export_campaign(db: Session, campaign_id: int) -> CampaignExportEnvelope | None:
    detail = get_campaign(db, campaign_id)
    if detail is None:
        return None
    update_model = CampaignUpdate(
        party_name=detail.party_name,
        difficulty=detail.difficulty,
        player_count=detail.player_count,
        xp=detail.xp,
        smart_assist=detail.smart_assist,
        notes=detail.notes,
        floors=detail.floors,
        players=detail.players,
        benefits=detail.benefits,
        achievements=detail.achievements,
    )
    return CampaignExportEnvelope(campaign=update_model)


def import_campaign(db: Session, envelope: CampaignExportEnvelope) -> CampaignDetailResponse:
    now = datetime.now(timezone.utc)
    data = envelope.campaign
    row = Campaign(
        party_name=data.party_name.strip(),
        difficulty=data.difficulty.strip(),
        player_count=data.player_count,
        xp=data.xp,
        smart_assist=data.smart_assist,
        notes=data.notes,
        floors_json=_dump_list(data.floors),
        players_json=_dump_list(data.players),
        benefits_json=_dump_obj(data.benefits),
        achievements_json=_dump_list(data.achievements),
        created_at=now,
        updated_at=now,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return serialize_detail(row)
