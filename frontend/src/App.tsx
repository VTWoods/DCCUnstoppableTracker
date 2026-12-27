import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CloudOff,
  Download,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  Minus,
  Moon,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
  Sun,
  User,
  Users,
} from "lucide-react";
import {
  createCampaign,
  deleteCampaign,
  duplicateCampaign,
  exportCampaign,
  getCampaign,
  getPreferences,
  importCampaign,
  listCampaigns,
  updateCampaign,
} from "./api/campaigns";
import {
  CampaignLibraryModal,
  NewCampaignModal,
} from "./components/CampaignModals";
import { CampaignSheetSideA } from "./components/CampaignSheetSideA";
import { CampaignSheetSideB } from "./components/CampaignSheetSideB";
import { DccEmblem } from "./components/GameIcons";
import {
  FLOOR_ORDINALS,
  computeLocalSummary,
  toUpdatePayload,
  type AppPreferences,
  type CampaignCreatePayload,
  type CampaignDetail,
  type CampaignExportEnvelope,
  type CampaignSummary,
  type SheetView,
  type ThemeMode,
} from "./types/campaign";

type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

const THEME_STORAGE_KEY = "dcc_tracker_theme";
const LAST_CAMPAIGN_KEY = "dcc_tracker_last_campaign_id";
const LAST_PLAYERS_KEY = "dcc_tracker_last_player_names";
const DRAFT_PREFIX = "dcc_tracker_unsaved_draft_";

function loadCachedPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(LAST_PLAYERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppPreferences>;
      return {
        last_player1_name:
          typeof parsed.last_player1_name === "string"
            ? parsed.last_player1_name
            : "",
        last_player2_name:
          typeof parsed.last_player2_name === "string"
            ? parsed.last_player2_name
            : "",
      };
    }
  } catch {
    // ignore storage failures
  }
  return { last_player1_name: "", last_player2_name: "" };
}

function loadInitialTheme(): ThemeMode {
  try {
    const param = new URLSearchParams(window.location.search).get("theme");
    if (param === "paper" || param === "system") return param;
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "paper" || saved === "system") return saved;
  } catch {
    // ignore storage failures
  }
  return "system";
}

function loadInitialView(): SheetView {
  try {
    const param = new URLSearchParams(window.location.search).get("side");
    if (param === "sideA" || param === "sideB" || param === "both") {
      return param;
    }
  } catch {
    // ignore
  }
  return "sideA";
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [sheetView, setSheetView] = useState<SheetView>(loadInitialView);

  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [preferences, setPreferences] = useState<AppPreferences>(
    loadCachedPreferences
  );
  const [activeCampaign, setActiveCampaign] = useState<CampaignDetail | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [showLibraryModal, setShowLibraryModal] = useState(false);

  const saveTimerRef = useRef<number | null>(null);
  const pendingCampaignRef = useRef<CampaignDetail | null>(null);
  const activeIdRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  // Apply theme to <html> + browser theme-color meta tag
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        "content",
        theme === "system" ? "#090b10" : "#eceae3"
      );
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const refreshList = useCallback(async (): Promise<CampaignSummary[]> => {
    const items = await listCampaigns();
    setCampaigns(items);
    return items;
  }, []);

  const rememberPlayerNames = useCallback(
    (p1Name?: string, p2Name?: string) => {
      const p1 = (p1Name ?? "").trim();
      const p2 = (p2Name ?? "").trim();
      if (!p1 && !p2) return;
      setPreferences((prev) => {
        const next: AppPreferences = {
          last_player1_name: p1 || prev.last_player1_name,
          last_player2_name: p2 || prev.last_player2_name,
        };
        try {
          localStorage.setItem(LAST_PLAYERS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const persistCampaignNow = useCallback(
    async (snapshot: CampaignDetail) => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      setSaveState("saving");
      try {
        const updated = await updateCampaign(
          snapshot.id,
          toUpdatePayload(snapshot)
        );
        pendingCampaignRef.current = null;
        try {
          localStorage.removeItem(`${DRAFT_PREFIX}${snapshot.id}`);
        } catch {
          // ignore
        }
        rememberPlayerNames(
          updated.players[0]?.player_name,
          updated.players[1]?.player_name
        );
        setCampaigns((prev) =>
          prev.map((c) =>
            c.id === updated.id
              ? {
                  ...c,
                  party_name: updated.party_name,
                  difficulty: updated.difficulty,
                  player_count: updated.player_count,
                  xp: updated.xp,
                  player1_name: updated.players[0]?.player_name ?? "",
                  player2_name: updated.players[1]?.player_name ?? "",
                  player1_crawler: updated.players[0]?.crawler ?? "",
                  player2_crawler: updated.players[1]?.crawler ?? "",
                  summary: updated.summary,
                  updated_at: updated.updated_at,
                }
              : c
          )
        );
        setSaveState("saved");
        setErrorBanner(null);
      } catch (err) {
        console.error("Failed to save campaign", err);
        setSaveState("error");
        setErrorBanner(
          "Could not reach server to persist changes. Your edits are cached locally and will retry when connected."
        );
      }
    },
    [rememberPlayerNames]
  );

  const flushPendingSave = useCallback(async () => {
    if (pendingCampaignRef.current) {
      await persistCampaignNow(pendingCampaignRef.current);
    }
  }, [persistCampaignNow]);

  const loadCampaignById = useCallback(
    async (id: number) => {
      await flushPendingSave();
      setLoading(true);
      try {
        const detail = await getCampaign(id);
        // Check if an unsaved local offline draft exists for this campaign
        let hydrated = detail;
        try {
          const rawDraft = localStorage.getItem(`${DRAFT_PREFIX}${id}`);
          if (rawDraft) {
            const parsedDraft = JSON.parse(rawDraft) as CampaignDetail;
            if (parsedDraft?.id === id) {
              hydrated = parsedDraft;
              pendingCampaignRef.current = parsedDraft;
              setSaveState("dirty");
            }
          }
        } catch {
          // ignore corrupted draft
        }

        setActiveCampaign(hydrated);
        activeIdRef.current = hydrated.id;
        setSaveState(pendingCampaignRef.current ? "dirty" : "saved");
        setErrorBanner(null);
        try {
          localStorage.setItem(LAST_CAMPAIGN_KEY, String(id));
        } catch {
          // ignore
        }
      } catch (err) {
        console.error(err);
        setErrorBanner("Failed to load campaign from server.");
      } finally {
        setLoading(false);
      }
    },
    [flushPendingSave]
  );

  // Initial boot load
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      setLoading(true);
      try {
        const [items, serverPrefs] = await Promise.all([
          refreshList(),
          getPreferences().catch(() => null),
        ]);
        if (cancelled) return;
        if (serverPrefs) {
          setPreferences(serverPrefs);
          try {
            localStorage.setItem(LAST_PLAYERS_KEY, JSON.stringify(serverPrefs));
          } catch {
            // ignore
          }
        }
        if (items.length === 0) {
          setActiveCampaign(null);
          activeIdRef.current = null;
          setLoading(false);
          return;
        }
        let targetId = items[0].id;
        try {
          const last = localStorage.getItem(LAST_CAMPAIGN_KEY);
          if (last) {
            const parsed = parseInt(last, 10);
            if (items.some((item) => item.id === parsed)) {
              targetId = parsed;
            }
          }
        } catch {
          // ignore
        }
        const detail = await getCampaign(targetId);
        if (cancelled) return;
        setActiveCampaign(detail);
        activeIdRef.current = detail.id;
        setSaveState("saved");
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setErrorBanner("Unable to connect to the campaign server.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [refreshList]);

  // Retry unsaved changes automatically when browser regains connectivity
  useEffect(() => {
    const onOnline = () => {
      if (pendingCampaignRef.current) {
        void persistCampaignNow(pendingCampaignRef.current);
      }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [persistCampaignNow]);

  // Schedule debounced save on every campaign mutation
  const handleCampaignChange = useCallback(
    (updater: (prev: CampaignDetail) => CampaignDetail) => {
      setActiveCampaign((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        pendingCampaignRef.current = next;
        try {
          localStorage.setItem(`${DRAFT_PREFIX}${next.id}`, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }

        setSaveState("dirty");
        if (saveTimerRef.current !== null) {
          window.clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = window.setTimeout(() => {
          if (pendingCampaignRef.current) {
            void persistCampaignNow(pendingCampaignRef.current);
          }
        }, 450);

        return next;
      });
    },
    [persistCampaignNow]
  );

  const handleCreateCampaign = async (payload: CampaignCreatePayload) => {
    await flushPendingSave();
    const created = await createCampaign(payload);
    rememberPlayerNames(
      created.players[0]?.player_name,
      created.players[1]?.player_name
    );
    await refreshList();
    setActiveCampaign(created);
    activeIdRef.current = created.id;
    setSaveState("saved");
    setSheetView("sideA");
    try {
      localStorage.setItem(LAST_CAMPAIGN_KEY, String(created.id));
    } catch {
      // ignore
    }
    showToast(`Created campaign "${created.party_name}"`);
  };

  const handleDuplicateCampaign = async (id: number) => {
    await flushPendingSave();
    const copy = await duplicateCampaign(id);
    await refreshList();
    setActiveCampaign(copy);
    activeIdRef.current = copy.id;
    setSaveState("saved");
    showToast(`Duplicated as "${copy.party_name}"`);
  };

  const handleExportCampaign = async (id: number) => {
    await flushPendingSave();
    const envelope = await exportCampaign(id);
    const blob = new Blob([JSON.stringify(envelope, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const slug = envelope.campaign.party_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `dcc-campaign-${slug || id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast("Exported campaign JSON backup");
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as CampaignExportEnvelope;
      const imported = await importCampaign(parsed);
      await refreshList();
      setActiveCampaign(imported);
      activeIdRef.current = imported.id;
      setSaveState("saved");
      setShowLibraryModal(false);
      showToast(`Imported "${imported.party_name}"`);
    } catch (err) {
      console.error(err);
      setErrorBanner(
        "Import failed: please select a valid DCC Unstoppable Tracker JSON backup file."
      );
    }
  };

  const handleDeleteCampaign = async (id: number) => {
    await deleteCampaign(id);
    try {
      localStorage.removeItem(`${DRAFT_PREFIX}${id}`);
    } catch {
      // ignore
    }
    const remaining = await refreshList();
    if (activeIdRef.current === id) {
      pendingCampaignRef.current = null;
      if (remaining.length > 0) {
        await loadCampaignById(remaining[0].id);
      } else {
        setActiveCampaign(null);
        activeIdRef.current = null;
      }
    }
    showToast("Campaign deleted");
  };

  const liveSummary = useMemo(() => {
    if (!activeCampaign) return null;
    return computeLocalSummary(activeCampaign);
  }, [activeCampaign]);

  return (
    <div className="system-grid-bg flex min-h-screen flex-col">
      {/* ====================================================================
          Sticky Top Navigation Bar (hidden on print)
         ==================================================================== */}
      <header
        className="no-print sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "var(--bg-header)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Brand + Campaign Switcher */}
          <div className="flex min-w-0 items-center gap-2.5">
            <DccEmblem className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-sheet-title truncate text-base font-black tracking-wider uppercase sm:text-lg">
                  DCC Unstoppable
                </h1>
                <span
                  className="hidden rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase sm:inline-block"
                  style={{
                    backgroundColor: "var(--accent-crimson-soft)",
                    color: "var(--accent-crimson)",
                  }}
                >
                  Tracker
                </span>
              </div>

              {campaigns.length > 0 && activeCampaign && (
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Select campaign"
                    value={activeCampaign.id}
                    onChange={(e) =>
                      void loadCampaignById(parseInt(e.target.value, 10))
                    }
                    className="max-w-[180px] truncate bg-transparent text-xs font-semibold outline-none sm:max-w-[260px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {campaigns.map((c) => (
                      <option
                        key={c.id}
                        value={c.id}
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {c.party_name} (F{c.summary.current_floor})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Sheet Side Switcher */}
            {activeCampaign && (
              <div
                className="flex items-center rounded-md border p-0.5"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface-alt)",
                }}
              >
                {(
                  [
                    { id: "sideA", label: "Side A" },
                    { id: "sideB", label: "Side B" },
                    { id: "both", label: "Both" },
                  ] as const
                ).map((tab) => {
                  const active = sheetView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSheetView(tab.id)}
                      className={`rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                        tab.id === "both" ? "hidden sm:inline-block" : ""
                      }`}
                      style={{
                        backgroundColor: active
                          ? "var(--accent-crimson)"
                          : "transparent",
                        color: active ? "#ffffff" : "var(--text-secondary)",
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Theme Toggle: System AI (Dark) vs Paper Sheet (Light) */}
            <button
              type="button"
              onClick={() =>
                setTheme((t) => (t === "system" ? "paper" : "system"))
              }
              title={
                theme === "system"
                  ? "Switch to Printable Paper Sheet (Light)"
                  : "Switch to DCC System AI (Dark)"
              }
              className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-bold transition-colors hover:opacity-85"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface-alt)",
                color: "var(--text-primary)",
              }}
            >
              {theme === "system" ? (
                <>
                  <Sun
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--accent-amber)" }}
                  />
                  <span className="hidden md:inline">Paper</span>
                </>
              ) : (
                <>
                  <Moon
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--accent-cyan)" }}
                  />
                  <span className="hidden md:inline">System AI</span>
                </>
              )}
            </button>

            {/* Print Both Sides */}
            {activeCampaign && (
              <button
                type="button"
                onClick={() => window.print()}
                title="Print Campaign Sheet (Side A & Side B)"
                className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-bold transition-colors hover:opacity-85"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface-alt)",
                }}
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Print</span>
              </button>
            )}

            {/* Campaign Roster */}
            <button
              type="button"
              onClick={() => setShowLibraryModal(true)}
              title="Manage saved campaigns & JSON backups"
              className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-bold transition-colors hover:opacity-85"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface-alt)",
              }}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                Campaigns ({campaigns.length})
              </span>
            </button>

            {/* New Campaign */}
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-extrabold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--accent-crimson)" }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {errorBanner && (
        <div
          className="no-print mx-auto mt-3 flex w-full max-w-[960px] items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-xs font-semibold"
          style={{
            borderColor: "var(--accent-crimson)",
            backgroundColor: "var(--accent-crimson-soft)",
            color: "var(--accent-crimson)",
          }}
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorBanner}
          </span>
          {pendingCampaignRef.current && (
            <button
              type="button"
              onClick={() =>
                pendingCampaignRef.current &&
                void persistCampaignNow(pendingCampaignRef.current)
              }
              className="flex shrink-0 items-center gap-1 rounded px-2.5 py-1 text-white"
              style={{ backgroundColor: "var(--accent-crimson)" }}
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          )}
        </div>
      )}

      {/* ====================================================================
          Main Workspace
         ==================================================================== */}
      <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col px-2.5 py-4 sm:px-5 sm:py-6">
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-20">
            <Loader2
              className="h-8 w-8 animate-spin"
              style={{ color: "var(--accent-crimson)" }}
            />
            <p className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
              Connecting to System AI Registry...
            </p>
          </div>
        ) : !activeCampaign || !liveSummary ? (
          /* Empty State: Welcome Crawler */
          <div className="flex flex-1 items-center justify-center py-10">
            <div
              className="dcc-sheet-card w-full max-w-lg rounded-sm p-6 text-center sm:p-8"
              style={{ backgroundColor: "var(--bg-sheet)" }}
            >
              <DccEmblem className="mx-auto mb-4 h-14 w-14" />
              <p
                className="text-xs font-extrabold tracking-[0.25em] uppercase"
                style={{ color: "var(--accent-crimson)" }}
              >
                NEW ACHIEVEMENT!
              </p>
              <h2 className="font-sheet-title mt-1 text-2xl font-black uppercase sm:text-3xl">
                Welcome, Crawler
              </h2>
              <p
                className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Track your <em>Dungeon Crawler Carl: Unstoppable</em> campaign
                across all 9 floors — complete with faithful Side A &amp; Side B
                campaign sheets, permanent card upgrades, XP benefits, and
                achievements persisted directly on your server.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-extrabold text-white uppercase shadow-lg transition-opacity hover:opacity-90"
                  style={{ backgroundColor: "var(--accent-crimson)" }}
                >
                  <Plus className="h-4 w-4" />
                  Create First Campaign
                </button>
                <label
                  className="flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-bold transition-colors hover:opacity-85"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-surface-alt)",
                  }}
                >
                  <Download className="h-4 w-4 rotate-180" />
                  Import Backup JSON
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void handleImportFile(file);
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ==============================================================
                Live Campaign HUD Ribbon (no-print)
               ============================================================== */}
            <div
              className="no-print mx-auto mb-4 grid w-full max-w-[960px] grid-cols-2 gap-2 rounded-md border p-2.5 sm:grid-cols-12 sm:items-center sm:gap-3"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface)",
              }}
            >
              {/* Campaign Score */}
              <div className="sm:col-span-4">
                <div
                  className="text-[10px] font-bold tracking-wider uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  Campaign Score
                </div>
                <div className="flex items-baseline gap-2">
                  <span
                    className="tabular-nums text-2xl font-black"
                    style={{ color: "var(--accent-amber)" }}
                  >
                    {liveSummary.campaign_score}
                  </span>
                  <span
                    className="tabular-nums truncate text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    F:{liveSummary.total_floor_score}
                    {liveSummary.defeat_penalty < 0
                      ? ` ${liveSummary.defeat_penalty}`
                      : ""}
                    {liveSummary.total_achievement_xp > 0
                      ? ` +A:${liveSummary.total_achievement_xp}`
                      : ""}
                  </span>
                </div>
              </div>

              {/* Quick Available XP */}
              <div className="sm:col-span-3">
                <div
                  className="text-[10px] font-bold tracking-wider uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  Available XP
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Subtract 1 XP"
                    onClick={() =>
                      handleCampaignChange((prev) => ({
                        ...prev,
                        xp: prev.xp - 1,
                      }))
                    }
                    className="flex h-6 w-6 items-center justify-center rounded border hover:opacity-80"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-surface-alt)",
                    }}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span
                    className="tabular-nums min-w-[2.2rem] text-center text-lg font-black"
                    style={{ color: "var(--accent-amber)" }}
                  >
                    {activeCampaign.xp}
                  </span>
                  <button
                    type="button"
                    aria-label="Add 1 XP"
                    onClick={() =>
                      handleCampaignChange((prev) => ({
                        ...prev,
                        xp: prev.xp + 1,
                      }))
                    }
                    className="flex h-6 w-6 items-center justify-center rounded border hover:opacity-80"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-surface-alt)",
                    }}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Floor Progress Pips */}
              <div className="col-span-2 sm:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div
                      className="text-[10px] font-bold tracking-wider uppercase"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Descent · {FLOOR_ORDINALS[liveSummary.current_floor - 1]}{" "}
                      Floor
                    </div>
                    <div className="mt-1 flex items-center gap-1">
                      {activeCampaign.floors.map((f) => {
                        const cleared = f.score !== null;
                        const isNext =
                          !cleared && f.floor === liveSummary.current_floor;
                        return (
                          <span
                            key={f.floor}
                            title={`${FLOOR_ORDINALS[f.floor - 1]} Floor: ${
                              cleared ? `Score ${f.score}` : "Not cleared"
                            }${f.defeats > 0 ? `, ${f.defeats} defeats` : ""}`}
                            className="flex h-4 w-4 items-center justify-center rounded-[3px] text-[9px] font-black tabular-nums"
                            style={{
                              backgroundColor: cleared
                                ? "var(--accent-emerald)"
                                : isNext
                                  ? "var(--accent-amber)"
                                  : "var(--bg-surface-alt)",
                              color:
                                cleared || isNext
                                  ? "#090b10"
                                  : "var(--text-muted)",
                              border: `1px solid ${
                                cleared
                                  ? "var(--accent-emerald)"
                                  : isNext
                                    ? "var(--accent-amber)"
                                    : "var(--border-subtle)"
                              }`,
                            }}
                          >
                            {f.floor}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Mode Pills & Save Status */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {/* 1P / 2P Toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        handleCampaignChange((prev) => ({
                          ...prev,
                          player_count: prev.player_count === 2 ? 1 : 2,
                        }))
                      }
                      title="Toggle between 1-Player Solo and 2-Player Co-op"
                      className="flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-surface-alt)",
                      }}
                    >
                      {activeCampaign.player_count === 2 ? (
                        <>
                          <Users className="h-3 w-3" />
                          2P
                        </>
                      ) : (
                        <>
                          <User className="h-3 w-3" />
                          1P
                        </>
                      )}
                    </button>

                    {/* Smart Assist Toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        handleCampaignChange((prev) => ({
                          ...prev,
                          smart_assist: !prev.smart_assist,
                        }))
                      }
                      title={
                        activeCampaign.smart_assist
                          ? "Smart Assist ON: Side B purchases offer XP deduction & Side A sync. Click for Strict Manual."
                          : "Strict Manual Mode: every field & circle edits independently. Click for Smart Assist."
                      }
                      className="flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold transition-colors"
                      style={{
                        borderColor: activeCampaign.smart_assist
                          ? "var(--accent-cyan)"
                          : "var(--border-subtle)",
                        backgroundColor: activeCampaign.smart_assist
                          ? "var(--accent-cyan-soft)"
                          : "var(--bg-surface-alt)",
                        color: activeCampaign.smart_assist
                          ? "var(--accent-cyan)"
                          : "var(--text-secondary)",
                      }}
                    >
                      <Sparkles className="h-3 w-3" />
                      {activeCampaign.smart_assist ? "Assist" : "Manual"}
                    </button>

                    {/* Save State Indicator */}
                    <span
                      className="flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold"
                      style={{
                        color:
                          saveState === "error"
                            ? "var(--accent-crimson)"
                            : saveState === "saved"
                              ? "var(--accent-emerald)"
                              : "var(--text-secondary)",
                      }}
                    >
                      {saveState === "saving" && (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Saving
                        </>
                      )}
                      {saveState === "dirty" && (
                        <>
                          <Layers className="h-3 w-3" />
                          Pending
                        </>
                      )}
                      {saveState === "saved" && (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Saved
                        </>
                      )}
                      {saveState === "error" && (
                        <>
                          <CloudOff className="h-3 w-3" />
                          Offline
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ==============================================================
                Campaign Sheets (Side A & Side B — Print renders both cleanly!)
               ============================================================== */}
            <div className="space-y-6">
              <div
                className={
                  sheetView === "sideB" ? "hidden print:block" : "block"
                }
              >
                <CampaignSheetSideA
                  campaign={activeCampaign}
                  summary={liveSummary}
                  onChange={handleCampaignChange}
                />
              </div>

              <div
                className={
                  sheetView === "sideA"
                    ? "hidden print:block print-page-break"
                    : sheetView === "both"
                      ? "block print-page-break"
                      : "block"
                }
              >
                <CampaignSheetSideB
                  campaign={activeCampaign}
                  summary={liveSummary}
                  onChange={handleCampaignChange}
                />
              </div>
            </div>

            {/* Mobile Quick-Flip Footer Bar */}
            <div className="no-print mx-auto mt-5 flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setSheetView((v) => (v === "sideA" ? "sideB" : "sideA"))
                }
                className="flex items-center gap-1.5 rounded border px-3 py-2 font-bold"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface)",
                }}
              >
                <FileText className="h-3.5 w-3.5" />
                Flip to {sheetView === "sideA" ? "Side B (XP & Achievements)" : "Side A (Party & Decks)"}
              </button>

              <button
                type="button"
                onClick={() => void handleExportCampaign(activeCampaign.id)}
                className="flex items-center gap-1.5 rounded border px-3 py-2 font-semibold"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-secondary)",
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Backup
              </button>
            </div>
          </>
        )}
      </main>

      {/* Modals */}
      {showNewModal && (
        <NewCampaignModal
          defaultPlayer1Name={preferences.last_player1_name}
          defaultPlayer2Name={preferences.last_player2_name}
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateCampaign}
        />
      )}

      {showLibraryModal && (
        <CampaignLibraryModal
          campaigns={campaigns}
          activeCampaignId={activeCampaign?.id ?? null}
          onClose={() => setShowLibraryModal(false)}
          onSelect={(id) => void loadCampaignById(id)}
          onNew={() => {
            setShowLibraryModal(false);
            setShowNewModal(true);
          }}
          onDuplicate={handleDuplicateCampaign}
          onExport={handleExportCampaign}
          onImportFile={handleImportFile}
          onDelete={handleDeleteCampaign}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          className="no-print fixed right-4 bottom-4 z-50 rounded-md border px-4 py-2.5 text-xs font-bold shadow-xl"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--accent-emerald)",
            color: "var(--text-primary)",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
