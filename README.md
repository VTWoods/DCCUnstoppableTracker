# DCC Unstoppable Campaign Tracker

An installable Progressive Web App (PWA) backed by a Python FastAPI + SQLite server that faithfully replicates **Campaign Sheet (Side A)** and **Campaign Sheet (Side B)** for *Dungeon Crawler Carl: Unstoppable*.

## Features

- **Faithful Side A — Floor Scores, Party Profiles & Deck Lists**:
  - Tracks **Floor Score** and **Defeats (`-3/defeat`)** across all **9 floors** (`1st`–`9th`) with live **Campaign Score** calculation (`Floor Scores − 3×Defeats + Achievement XP`).
  - **Party Name**, **Difficulty** (with `Normal`, `Hard`, `Expert`, `Unbeatable` presets or custom text), and **XP** counter.
  - Supports both **1-Player Solo** and **2-Player Co-op** campaigns (`Crawler`, `Race`, `Class`, `Starting Health`, `Starting Mana`, `Starting Gold`).
  - Complete **Deck List** pre-populated with the official 14 starting slots (`6× Strike`, `New Achievement!`, `Rest`, `Character Card A/B/C`, and `3× ???` blanks) plus expandable slots, inline **upgrade notes**, **starting-hand checkmarks**, **cross-out / eliminate** toggles, and **Signature Card (level 1 & level 2)** tracking.
- **Faithful Side B — XP Benefits & Achievements**:
  - Replicates all 6 **XP Benefit** rows with clickable P1/P2 purchase circles (`5 XP` permanently eliminate a starting card, `4 XP` Master a Level 1 Card, `8 XP` Master a Level 2 Card, `5 XP` starting-hand checkmark ×2, plus unlimited `X+1` and `X+3` permanent upgrade logs).
  - **Smart Assist Mode (toggleable to Strict Manual)**: Purchasing Side B benefits optionally deducts XP and automatically crosses out eliminated cards, fills mastered cards into Side A blanks, toggles checkmarks, or appends permanent upgrades directly onto your Side A deck list—while keeping every field freely editable at all times.
  - **Two-Column Achievements Sheet**: 28 ruled lines (dynamically expandable) with XP tracking, duplicate-achievement warning (*each achievement can only be completed once*), floor/player tags, and optional XP pool sync.
- **Dual Themes & Print-Ready Sheets**:
  - **System AI (Dark)** theme designed for tabletop phone/tablet play.
  - **Paper Sheet (Light)** toggle and dedicated `@media print` stylesheet that prints Side A and Side B cleanly across two black-and-white sheets.
- **Persisted Multi-Campaign Server & Offline Resilience**:
  - Persists unlimited campaigns in SQLite (`DCC_DATA_DIR/dcc_campaigns.db`) with debounced auto-save, local offline draft recovery, campaign duplication, and full **JSON export / import** backups.

## Quick Start

### Container (Docker / Podman)

```bash
cp .env.example .env
docker build -t dcc-unstoppable-tracker:latest .
docker run --rm -p 127.0.0.1:8000:8000 -v "$(pwd)/data:/data" --env-file .env dcc-unstoppable-tracker:latest
```

Then open `http://127.0.0.1:8000` (and install it to your home screen as a PWA).

### Local Development

**Backend (Python 3.11+):**

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

**Frontend (Node 20+):**

```bash
cd frontend
npm install
npm run dev
```

**Run Backend Tests:**

```bash
cd backend
.venv/bin/pytest
```

## API Overview

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/campaigns` | List all saved campaigns with computed summaries |
| `POST` | `/api/campaigns` | Create a new campaign initialized with official Side A/B defaults |
| `GET` | `/api/campaigns/{id}` | Fetch full campaign state (Side A + Side B) |
| `PUT` | `/api/campaigns/{id}` | Persist full campaign state atomically |
| `POST` | `/api/campaigns/{id}/duplicate` | Clone an existing campaign |
| `GET` | `/api/campaigns/{id}/export` | Export campaign as a versioned JSON backup |
| `POST` | `/api/campaigns/import` | Import a campaign from a JSON backup |
| `DELETE` | `/api/campaigns/{id}` | Delete a campaign |

## Disclaimer

This is an unofficial fan-made utility for *Dungeon Crawler Carl: Unstoppable*. Original game design, campaign sheets, and intellectual property belong to Matt Dinniman, LLC and Renegade Game Studios.

## License

Copyright (C) 2026 Mike Woods

DCCUnstoppableTracker is licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)**. See [LICENSE](LICENSE) for the full text.
