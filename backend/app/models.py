from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Campaign(Base):
    __tablename__ = "campaigns"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    party_name: Mapped[str] = mapped_column(String(200), nullable=False, default="New Crawl Party")
    difficulty: Mapped[str] = mapped_column(String(100), nullable=False, default="Normal")
    player_count: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    xp: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    smart_assist: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    floors_json: Mapped[str] = mapped_column(Text, nullable=False)
    players_json: Mapped[str] = mapped_column(Text, nullable=False)
    benefits_json: Mapped[str] = mapped_column(Text, nullable=False)
    achievements_json: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow
    )


class AppPreferences(Base):
    __tablename__ = "app_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    last_player1_name: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    last_player2_name: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow
    )
