from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .config import settings
from .database import Base, engine, get_db
from .schemas import (
    CampaignCreate,
    CampaignDetailResponse,
    CampaignExportEnvelope,
    CampaignSummaryResponse,
    CampaignUpdate,
    PreferencesResponse,
    PreferencesUpdate,
)
from .services.campaign_service import (
    create_campaign,
    delete_campaign,
    duplicate_campaign,
    export_campaign,
    get_campaign,
    get_preferences,
    import_campaign,
    list_campaigns,
    update_campaign,
    update_preferences,
)

logger = logging.getLogger("dcc-unstoppable-tracker")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="DCC Unstoppable Campaign Tracker",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": "dcc-unstoppable-tracker"}


@app.get("/api/preferences", response_model=PreferencesResponse)
def api_get_preferences(db: Session = Depends(get_db)) -> PreferencesResponse:
    return get_preferences(db)


@app.put("/api/preferences", response_model=PreferencesResponse)
def api_update_preferences(
    payload: PreferencesUpdate,
    db: Session = Depends(get_db),
) -> PreferencesResponse:
    return update_preferences(db, payload)


@app.get("/api/campaigns", response_model=list[CampaignSummaryResponse])
def api_list_campaigns(db: Session = Depends(get_db)) -> list[CampaignSummaryResponse]:
    return list_campaigns(db)


@app.post("/api/campaigns", response_model=CampaignDetailResponse, status_code=201)
def api_create_campaign(
    payload: CampaignCreate,
    db: Session = Depends(get_db),
) -> CampaignDetailResponse:
    return create_campaign(db, payload)


@app.post("/api/campaigns/import", response_model=CampaignDetailResponse, status_code=201)
def api_import_campaign(
    payload: CampaignExportEnvelope,
    db: Session = Depends(get_db),
) -> CampaignDetailResponse:
    return import_campaign(db, payload)


@app.get("/api/campaigns/{campaign_id}", response_model=CampaignDetailResponse)
def api_get_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
) -> CampaignDetailResponse:
    detail = get_campaign(db, campaign_id)
    if detail is None:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    return detail


@app.put("/api/campaigns/{campaign_id}", response_model=CampaignDetailResponse)
def api_update_campaign(
    campaign_id: int,
    payload: CampaignUpdate,
    db: Session = Depends(get_db),
) -> CampaignDetailResponse:
    detail = update_campaign(db, campaign_id, payload)
    if detail is None:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    return detail


@app.post("/api/campaigns/{campaign_id}/duplicate", response_model=CampaignDetailResponse, status_code=201)
def api_duplicate_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
) -> CampaignDetailResponse:
    detail = duplicate_campaign(db, campaign_id)
    if detail is None:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    return detail


@app.get("/api/campaigns/{campaign_id}/export", response_model=CampaignExportEnvelope)
def api_export_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
) -> CampaignExportEnvelope:
    envelope = export_campaign(db, campaign_id)
    if envelope is None:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    return envelope


@app.delete("/api/campaigns/{campaign_id}")
def api_delete_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    deleted = delete_campaign(db, campaign_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    return {"deleted": True}


# Serve built React PWA bundle when present
_frontend_dir = settings.frontend_dist_dir
if _frontend_dir.exists() and (_frontend_dir / "index.html").exists():
    assets_dir = _frontend_dir / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="Not found.")
        candidate = (_frontend_dir / full_path).resolve()
        if full_path and candidate.is_file() and _frontend_dir.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(_frontend_dir / "index.html")
