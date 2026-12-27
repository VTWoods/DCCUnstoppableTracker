from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parents[2]


def _default_data_dir() -> Path:
    env_val = os.getenv("DCC_DATA_DIR")
    if env_val:
        return Path(env_val)
    return _REPO_ROOT / "data"


def _default_frontend_dist_dir() -> Path:
    env_val = os.getenv("FRONTEND_DIST_DIR")
    if env_val:
        return Path(env_val)
    return _REPO_ROOT / "frontend" / "dist"


def _parse_cors_origins() -> list[str]:
    raw = os.getenv("DCC_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


@dataclass
class Settings:
    data_dir: Path = field(default_factory=_default_data_dir)
    frontend_dist_dir: Path = field(default_factory=_default_frontend_dist_dir)
    cors_origins: list[str] = field(default_factory=_parse_cors_origins)

    @property
    def db_path(self) -> Path:
        return self.data_dir / "dcc_campaigns.db"


settings = Settings()
