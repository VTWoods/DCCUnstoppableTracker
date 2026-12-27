from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field, field_validator


def _new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


CardKind = Literal["starting", "character", "mastered_l1", "mastered_l2", "added"]
AchievementOwner = Literal["party", "p1", "p2"]
UpgradeTier = Literal["basic", "advanced"]


class FloorRecord(BaseModel):
    floor: int = Field(..., ge=1, le=9)
    score: int | None = None
    defeats: int = Field(default=0, ge=0, le=999)


class DeckCard(BaseModel):
    id: str = Field(default_factory=lambda: _new_id("card"))
    default_label: str = Field(default="???", max_length=120)
    name: str = Field(default="", max_length=200)
    kind: CardKind = "added"
    checked: bool = False
    eliminated: bool = False
    upgrades: str = Field(default="", max_length=300)


class PlayerSheet(BaseModel):
    slot: Literal[1, 2]
    player_name: str = Field(default="", max_length=120)
    crawler: str = Field(default="", max_length=120)
    race: str = Field(default="", max_length=120)
    crawler_class: str = Field(default="", max_length=120)
    starting_health: str = Field(default="", max_length=40)
    starting_mana: str = Field(default="", max_length=40)
    starting_gold: str = Field(default="", max_length=40)
    signature_card_l1: str = Field(default="", max_length=200)
    signature_card_l1_upgrades: str = Field(default="", max_length=200)
    signature_card_l2: str = Field(default="", max_length=200)
    signature_card_l2_upgrades: str = Field(default="", max_length=200)
    deck: list[DeckCard] = Field(default_factory=list)


class BenefitCircles(BaseModel):
    p1: list[bool]
    p2: list[bool]


class UpgradePurchase(BaseModel):
    id: str = Field(default_factory=lambda: _new_id("upg"))
    player_slot: Literal[1, 2]
    tier: UpgradeTier
    card_id: str | None = None
    card_label: str = Field(default="", max_length=200)
    upgrade_name: str = Field(default="", max_length=200)
    upgrade_cost_x: int = Field(default=0, ge=0, le=99)
    xp_spent: int = Field(default=0, ge=0, le=200)
    floor: int | None = Field(default=None, ge=1, le=9)
    created_at: str = Field(default_factory=_now_iso)


class BenefitsSheet(BaseModel):
    eliminate_starting: BenefitCircles = Field(
        default_factory=lambda: BenefitCircles(p1=[False], p2=[False])
    )
    master_level_1: BenefitCircles = Field(
        default_factory=lambda: BenefitCircles(p1=[False], p2=[False])
    )
    master_level_2: BenefitCircles = Field(
        default_factory=lambda: BenefitCircles(p1=[False], p2=[False])
    )
    starting_hand_check: BenefitCircles = Field(
        default_factory=lambda: BenefitCircles(p1=[False, False], p2=[False, False])
    )
    upgrade_purchases: list[UpgradePurchase] = Field(default_factory=list)

    @field_validator("eliminate_starting", "master_level_1", "master_level_2")
    @classmethod
    def _ensure_single_circle(cls, value: BenefitCircles) -> BenefitCircles:
        return BenefitCircles(
            p1=[bool(value.p1[0])] if value.p1 else [False],
            p2=[bool(value.p2[0])] if value.p2 else [False],
        )

    @field_validator("starting_hand_check")
    @classmethod
    def _ensure_double_circles(cls, value: BenefitCircles) -> BenefitCircles:
        p1 = [bool(x) for x in value.p1[:2]]
        p2 = [bool(x) for x in value.p2[:2]]
        while len(p1) < 2:
            p1.append(False)
        while len(p2) < 2:
            p2.append(False)
        return BenefitCircles(p1=p1, p2=p2)


class AchievementEntry(BaseModel):
    id: str = Field(default_factory=lambda: _new_id("ach"))
    title: str = Field(..., min_length=1, max_length=240)
    xp: int | None = Field(default=None, ge=0, le=999)
    floor: int | None = Field(default=None, ge=1, le=9)
    player: AchievementOwner = "party"
    notes: str = Field(default="", max_length=400)
    created_at: str = Field(default_factory=_now_iso)


class CampaignComputedSummary(BaseModel):
    floors_completed: int
    current_floor: int
    total_floor_score: int
    total_defeats: int
    defeat_penalty: int
    achievement_count: int
    total_achievement_xp: int
    campaign_score: int
    total_benefits_purchased: int


class PreferencesResponse(BaseModel):
    last_player1_name: str = ""
    last_player2_name: str = ""


class PreferencesUpdate(BaseModel):
    last_player1_name: str | None = Field(default=None, max_length=120)
    last_player2_name: str | None = Field(default=None, max_length=120)


class CampaignCreate(BaseModel):
    party_name: str = Field(default="New Crawl Party", min_length=1, max_length=200)
    difficulty: str = Field(default="Normal", max_length=100)
    player_count: Literal[1, 2] = 2
    player1_name: str | None = Field(default=None, max_length=120)
    player2_name: str | None = Field(default=None, max_length=120)
    player1_crawler: str = Field(default="", max_length=120)
    player2_crawler: str = Field(default="", max_length=120)
    smart_assist: bool = True
    notes: str = Field(default="", max_length=4000)


class CampaignUpdate(BaseModel):
    party_name: str = Field(..., min_length=1, max_length=200)
    difficulty: str = Field(default="", max_length=100)
    player_count: Literal[1, 2] = 2
    xp: int = Field(default=0, ge=-999, le=99999)
    smart_assist: bool = True
    notes: str = Field(default="", max_length=4000)
    floors: list[FloorRecord]
    players: list[PlayerSheet]
    benefits: BenefitsSheet
    achievements: list[AchievementEntry]

    @field_validator("floors")
    @classmethod
    def _validate_floors(cls, floors: list[FloorRecord]) -> list[FloorRecord]:
        by_num = {f.floor: f for f in floors}
        return [
            by_num.get(n, FloorRecord(floor=n, score=None, defeats=0))
            for n in range(1, 10)
        ]

    @field_validator("players")
    @classmethod
    def _validate_players(cls, players: list[PlayerSheet]) -> list[PlayerSheet]:
        by_slot = {p.slot: p for p in players}
        if 1 not in by_slot or 2 not in by_slot:
            raise ValueError("Players list must include slots 1 and 2.")
        return [by_slot[1], by_slot[2]]


class CampaignSummaryResponse(BaseModel):
    id: int
    party_name: str
    difficulty: str
    player_count: Literal[1, 2]
    xp: int
    player1_name: str = ""
    player2_name: str = ""
    player1_crawler: str
    player2_crawler: str
    summary: CampaignComputedSummary
    created_at: datetime
    updated_at: datetime


class CampaignDetailResponse(BaseModel):
    id: int
    party_name: str
    difficulty: str
    player_count: Literal[1, 2]
    xp: int
    smart_assist: bool
    notes: str
    floors: list[FloorRecord]
    players: list[PlayerSheet]
    benefits: BenefitsSheet
    achievements: list[AchievementEntry]
    summary: CampaignComputedSummary
    created_at: datetime
    updated_at: datetime


class CampaignExportEnvelope(BaseModel):
    schema_version: int = 1
    app: str = "dcc-unstoppable-tracker"
    exported_at: str = Field(default_factory=_now_iso)
    campaign: CampaignUpdate


def default_floors() -> list[FloorRecord]:
    return [FloorRecord(floor=n, score=None, defeats=0) for n in range(1, 10)]


def default_deck(slot: Literal[1, 2]) -> list[DeckCard]:
    prefix = f"p{slot}"
    rows: list[DeckCard] = []
    for idx in range(1, 7):
        rows.append(
            DeckCard(
                id=f"{prefix}_strike_{idx}",
                default_label="Strike",
                name="Strike",
                kind="starting",
            )
        )
    rows.append(
        DeckCard(
            id=f"{prefix}_new_achievement",
            default_label="New Achievement!",
            name="New Achievement!",
            kind="starting",
        )
    )
    rows.append(
        DeckCard(
            id=f"{prefix}_rest",
            default_label="Rest",
            name="Rest",
            kind="starting",
        )
    )
    for letter in ("A", "B", "C"):
        rows.append(
            DeckCard(
                id=f"{prefix}_char_{letter.lower()}",
                default_label=f"Character Card {letter}",
                name="",
                kind="character",
            )
        )
    for idx in range(1, 4):
        rows.append(
            DeckCard(
                id=f"{prefix}_blank_{idx}",
                default_label="???",
                name="",
                kind="added",
            )
        )
    return rows


def default_players(
    player1_crawler: str = "",
    player2_crawler: str = "",
    player1_name: str = "",
    player2_name: str = "",
) -> list[PlayerSheet]:
    return [
        PlayerSheet(
            slot=1,
            player_name=player1_name.strip(),
            crawler=player1_crawler.strip(),
            deck=default_deck(1),
        ),
        PlayerSheet(
            slot=2,
            player_name=player2_name.strip(),
            crawler=player2_crawler.strip(),
            deck=default_deck(2),
        ),
    ]


def default_benefits() -> BenefitsSheet:
    return BenefitsSheet()
