import { useState } from "react";
import {
  Copy,
  Download,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Users,
  User,
  X,
} from "lucide-react";
import {
  type CampaignCreatePayload,
  type CampaignSummary,
} from "../types/campaign";
import { CrawlerSelect } from "./CrawlerSelect";
import { DifficultySelect } from "./DifficultySelect";

interface NewCampaignModalProps {
  defaultPlayer1Name: string;
  defaultPlayer2Name: string;
  onClose: () => void;
  onCreate: (payload: CampaignCreatePayload) => Promise<void>;
}

export function NewCampaignModal({
  defaultPlayer1Name,
  defaultPlayer2Name,
  onClose,
  onCreate,
}: NewCampaignModalProps) {
  const [partyName, setPartyName] = useState("");
  const [difficulty, setDifficulty] = useState("Normal");
  const [playerCount, setPlayerCount] = useState<1 | 2>(2);
  const [player1Name, setPlayer1Name] = useState(defaultPlayer1Name);
  const [player2Name, setPlayer2Name] = useState(defaultPlayer2Name);
  const [player1Crawler, setPlayer1Crawler] = useState("Carl");
  const [player2Crawler, setPlayer2Crawler] = useState("Princess Donut");
  const [smartAssist, setSmartAssist] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreate({
        party_name: partyName.trim() || "New Crawl Party",
        difficulty: difficulty.trim() || "Normal",
        player_count: playerCount,
        player1_name: player1Name.trim(),
        player2_name: playerCount === 2 ? player2Name.trim() : "",
        player1_crawler: player1Crawler.trim(),
        player2_crawler: playerCount === 2 ? player2Crawler.trim() : "",
        smart_assist: smartAssist,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-lg border p-5 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p
              className="text-[11px] font-bold tracking-[0.2em] uppercase"
              style={{ color: "var(--accent-crimson)" }}
            >
              System AI Intake
            </p>
            <h2 className="text-lg font-black">Start New Campaign</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 hover:bg-black/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label
              htmlFor="new-party-name"
              className="mb-1 block text-xs font-bold uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              Party Name
            </label>
            <input
              id="new-party-name"
              type="text"
              autoFocus
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              placeholder="e.g. Royal Court of Princess Donut"
              className="w-full rounded border px-3 py-2 text-sm font-semibold outline-none focus:ring-2"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-input)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-difficulty"
                className="mb-1 block text-xs font-bold uppercase"
                style={{ color: "var(--text-secondary)" }}
              >
                Difficulty
              </label>
              <DifficultySelect
                id="new-difficulty"
                value={difficulty}
                variant="modal"
                onChange={setDifficulty}
              />
            </div>

            <div>
              <span
                className="mb-1 block text-xs font-bold uppercase"
                style={{ color: "var(--text-secondary)" }}
              >
                Mode
              </span>
              <div
                className="grid grid-cols-2 rounded border p-0.5"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-input)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setPlayerCount(1)}
                  className="flex items-center justify-center gap-1 rounded py-1.5 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor:
                      playerCount === 1
                        ? "var(--accent-crimson)"
                        : "transparent",
                    color:
                      playerCount === 1 ? "#ffffff" : "var(--text-secondary)",
                  }}
                >
                  <User className="h-3.5 w-3.5" />
                  1P Solo
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerCount(2)}
                  className="flex items-center justify-center gap-1 rounded py-1.5 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor:
                      playerCount === 2
                        ? "var(--accent-crimson)"
                        : "transparent",
                    color:
                      playerCount === 2 ? "#ffffff" : "var(--text-secondary)",
                  }}
                >
                  <Users className="h-3.5 w-3.5" />
                  2P Co-op
                </button>
              </div>
            </div>
          </div>

          {/* Player 1 */}
          <div
            className="rounded border p-3"
            style={{
              borderColor: "var(--border-subtle)",
              backgroundColor: "var(--bg-surface-alt)",
            }}
          >
            <div className="mb-2 text-[11px] font-extrabold tracking-wider uppercase">
              Player 1
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-p1-name"
                  className="mb-1 block text-xs font-bold uppercase"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Player Name
                </label>
                <input
                  id="new-p1-name"
                  type="text"
                  value={player1Name}
                  onChange={(e) => setPlayer1Name(e.target.value)}
                  placeholder="Player 1 name"
                  className="w-full rounded border px-3 py-2 text-sm"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor="new-p1-crawler"
                  className="mb-1 block text-xs font-bold uppercase"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Crawler
                </label>
                <CrawlerSelect
                  id="new-p1-crawler"
                  value={player1Crawler}
                  variant="modal"
                  onChange={setPlayer1Crawler}
                />
              </div>
            </div>
          </div>

          {/* Player 2 */}
          {playerCount === 2 && (
            <div
              className="rounded border p-3"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface-alt)",
              }}
            >
              <div className="mb-2 text-[11px] font-extrabold tracking-wider uppercase">
                Player 2
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-p2-name"
                    className="mb-1 block text-xs font-bold uppercase"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Player Name
                  </label>
                  <input
                    id="new-p2-name"
                    type="text"
                    value={player2Name}
                    onChange={(e) => setPlayer2Name(e.target.value)}
                    placeholder="Player 2 name"
                    className="w-full rounded border px-3 py-2 text-sm"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-p2-crawler"
                    className="mb-1 block text-xs font-bold uppercase"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Crawler
                  </label>
                  <CrawlerSelect
                    id="new-p2-crawler"
                    value={player2Crawler}
                    variant="modal"
                    onChange={setPlayer2Crawler}
                  />
                </div>
              </div>
            </div>
          )}

          <label
            className="flex cursor-pointer items-start gap-2.5 rounded border p-2.5 text-xs"
            style={{
              borderColor: "var(--border-subtle)",
              backgroundColor: "var(--bg-surface-alt)",
            }}
          >
            <input
              type="checkbox"
              checked={smartAssist}
              onChange={(e) => setSmartAssist(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-cyan-500"
            />
            <div>
              <div className="flex items-center gap-1 font-bold">
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--accent-cyan)" }}
                />
                Enable Smart Assist
              </div>
              <p
                className="mt-0.5 leading-snug"
                style={{ color: "var(--text-secondary)" }}
              >
                Offers XP auto-deduction and Side A deck sync when purchasing
                Side B benefits. You can toggle back to Strict Manual anytime.
              </p>
            </div>
          </label>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border px-3 py-2 text-xs font-bold"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-1.5 rounded px-4 py-2 text-xs font-extrabold text-white uppercase disabled:opacity-50"
            style={{ backgroundColor: "var(--accent-crimson)" }}
          >
            <Plus className="h-4 w-4" />
            {submitting ? "Creating..." : "Enter Dungeon"}
          </button>
        </div>
      </form>
    </div>
  );
}

interface CampaignLibraryModalProps {
  campaigns: CampaignSummary[];
  activeCampaignId: number | null;
  onClose: () => void;
  onSelect: (id: number) => void;
  onNew: () => void;
  onDuplicate: (id: number) => Promise<void>;
  onExport: (id: number) => Promise<void>;
  onImportFile: (file: File) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function CampaignLibraryModal({
  campaigns,
  activeCampaignId,
  onClose,
  onSelect,
  onNew,
  onDuplicate,
  onExport,
  onImportFile,
  onDelete,
}: CampaignLibraryModalProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg border shadow-2xl"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
        }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <p
              className="text-[11px] font-bold tracking-[0.2em] uppercase"
              style={{ color: "var(--accent-amber)" }}
            >
              Persisted Campaigns
            </p>
            <h2 className="text-lg font-black">Campaign Roster</h2>
          </div>
          <div className="flex items-center gap-2">
            <label
              className="flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-bold transition-colors hover:opacity-85"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface-alt)",
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void onImportFile(file);
                    e.target.value = "";
                  }
                }}
              />
            </label>
            <button
              type="button"
              onClick={onNew}
              className="flex items-center gap-1 rounded px-3 py-1.5 text-xs font-extrabold text-white"
              style={{ backgroundColor: "var(--accent-crimson)" }}
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close roster"
              className="rounded p-1 hover:bg-black/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {campaigns.length === 0 ? (
            <p
              className="py-8 text-center text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              No saved campaigns yet. Create one or import a JSON backup.
            </p>
          ) : (
            campaigns.map((c) => {
              const isActive = c.id === activeCampaignId;
              const formatSlot = (
                name: string,
                crawler: string,
                fallback: string
              ) => {
                const n = name.trim();
                const cr = crawler.trim();
                if (n && cr) return `${n} (${cr})`;
                return n || cr || fallback;
              };
              const crawlers =
                c.player_count === 1
                  ? formatSlot(c.player1_name, c.player1_crawler, "Solo Crawler")
                  : [
                      formatSlot(c.player1_name, c.player1_crawler, "P1"),
                      formatSlot(c.player2_name, c.player2_crawler, "P2"),
                    ].join(" & ");

              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3.5 transition-colors"
                  style={{
                    borderColor: isActive
                      ? "var(--accent-crimson)"
                      : "var(--border-subtle)",
                    backgroundColor: isActive
                      ? "var(--accent-crimson-soft)"
                      : "var(--bg-surface-alt)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(c.id);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-extrabold">
                        {c.party_name}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                        style={{
                          backgroundColor: "var(--bg-sheet)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {c.difficulty || "Normal"}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: "var(--accent-cyan-soft)",
                          color: "var(--accent-cyan)",
                        }}
                      >
                        {c.player_count}P
                      </span>
                    </div>
                    <div
                      className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <span>{crawlers}</span>
                      <span className="tabular-nums">
                        Floor {c.summary.current_floor}/9
                      </span>
                      <span
                        className="tabular-nums font-bold"
                        style={{ color: "var(--accent-amber)" }}
                      >
                        Score: {c.summary.campaign_score}
                      </span>
                      <span className="tabular-nums">XP: {c.xp}</span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void onDuplicate(c.id)}
                      title="Duplicate campaign"
                      className="rounded p-2 hover:bg-black/15"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onExport(c.id)}
                      title="Export JSON backup"
                      className="rounded p-2 hover:bg-black/15"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    {confirmDeleteId === c.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete(c.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded px-2.5 py-1 text-xs font-extrabold text-white"
                        style={{ backgroundColor: "var(--accent-crimson)" }}
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(c.id)}
                        title="Delete campaign"
                        className="rounded p-2 hover:bg-black/15"
                        style={{ color: "var(--accent-crimson)" }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
