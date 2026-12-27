import { Check, Minus, Plus, Trash2 } from "lucide-react";
import {
  FLOOR_ORDINALS,
  cardDisplayLabel,
  createClientId,
  type CampaignComputedSummary,
  type CampaignDetail,
  type DeckCard,
  type PlayerSheet,
} from "../types/campaign";
import { CrawlerSelect } from "./CrawlerSelect";
import { DifficultySelect } from "./DifficultySelect";
import { EliminateIcon } from "./GameIcons";
import { SheetFrame } from "./SheetFrame";

interface CampaignSheetSideAProps {
  campaign: CampaignDetail;
  summary: CampaignComputedSummary;
  onChange: (updater: (prev: CampaignDetail) => CampaignDetail) => void;
}

export function CampaignSheetSideA({
  campaign,
  summary,
  onChange,
}: CampaignSheetSideAProps) {
  const visiblePlayers =
    campaign.player_count === 1 ? [campaign.players[0]] : campaign.players;

  const updateFloor = (
    floorNum: number,
    patch: Partial<{ score: number | null; defeats: number }>
  ) => {
    onChange((prev) => ({
      ...prev,
      floors: prev.floors.map((f) =>
        f.floor === floorNum ? { ...f, ...patch } : f
      ),
    }));
  };

  const updatePlayer = (
    slot: 1 | 2,
    updater: (player: PlayerSheet) => PlayerSheet
  ) => {
    onChange((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.slot === slot ? updater(p) : p)),
    }));
  };

  const updateCard = (
    slot: 1 | 2,
    cardId: string,
    patch: Partial<DeckCard>
  ) => {
    updatePlayer(slot, (player) => ({
      ...player,
      deck: player.deck.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
    }));
  };

  const addCardRow = (slot: 1 | 2) => {
    updatePlayer(slot, (player) => ({
      ...player,
      deck: [
        ...player.deck,
        {
          id: createClientId(`p${slot}_extra`),
          default_label: "???",
          name: "",
          kind: "added",
          checked: false,
          eliminated: false,
          upgrades: "",
        },
      ],
    }));
  };

  const removeCardRow = (slot: 1 | 2, cardId: string) => {
    updatePlayer(slot, (player) => ({
      ...player,
      deck: player.deck.filter((c) => c.id !== cardId),
    }));
  };

  return (
    <SheetFrame
      title="CAMPAIGN SHEET (SIDE A)"
      sideBadge="WORLD DUNGEON CRAWLER REGISTRY"
    >
      {/* ================================================================
          Top Floor Score & Defeats Grid (Floors 1st - 9th)
         ================================================================ */}
      <div className="mb-4 overflow-x-auto">
        <div className="min-w-[660px]">
          <div className="grid grid-cols-[120px_repeat(9,minmax(0,1fr))] items-stretch">
            {/* Row 1: Floor Score */}
            <div className="flex flex-col justify-center pr-3 py-2">
              <span className="text-sm font-bold tracking-tight">
                Floor Score
              </span>
            </div>
            {campaign.floors.map((floor, idx) => {
              const isCurrent =
                floor.floor === summary.current_floor && floor.score === null;
              return (
                <div
                  key={`score-${floor.floor}`}
                  className="dcc-grid-border relative flex flex-col border-t-2 border-r-2 border-b first-of-type:border-l-2"
                  style={{
                    borderLeftWidth: idx === 0 ? "2px" : undefined,
                    backgroundColor: isCurrent
                      ? "var(--accent-amber-soft)"
                      : undefined,
                  }}
                >
                  <label
                    htmlFor={`floor-score-${floor.floor}`}
                    className="px-1.5 pt-1 text-[11px] font-bold select-none"
                    style={{
                      color: isCurrent
                        ? "var(--accent-amber)"
                        : "var(--text-secondary)",
                    }}
                  >
                    {FLOOR_ORDINALS[idx]}
                  </label>
                  <input
                    id={`floor-score-${floor.floor}`}
                    type="number"
                    inputMode="numeric"
                    aria-label={`${FLOOR_ORDINALS[idx]} floor score`}
                    value={floor.score ?? ""}
                    placeholder="—"
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      updateFloor(floor.floor, {
                        score: raw === "" ? null : parseInt(raw, 10) || 0,
                      });
                    }}
                    className="dcc-input tabular-nums w-full px-1 pb-1.5 text-center text-base font-bold"
                  />
                </div>
              );
            })}

            {/* Row 2: Defeats (-3/defeat) */}
            <div className="flex flex-col justify-center pr-3 py-2">
              <span className="text-sm font-bold tracking-tight leading-tight">
                Defeats
              </span>
              <span
                className="text-[11px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                (-3/defeat)
              </span>
            </div>
            {campaign.floors.map((floor, idx) => (
              <div
                key={`defeats-${floor.floor}`}
                className="dcc-grid-border group relative flex items-center justify-center border-r-2 border-b-2"
                style={{
                  borderLeftWidth: idx === 0 ? "2px" : undefined,
                  backgroundColor:
                    floor.defeats > 0 ? "var(--accent-crimson-soft)" : undefined,
                }}
              >
                <button
                  type="button"
                  title="Decrease defeats"
                  aria-label={`Decrease ${FLOOR_ORDINALS[idx]} floor defeats`}
                  onClick={() =>
                    updateFloor(floor.floor, {
                      defeats: Math.max(0, floor.defeats - 1),
                    })
                  }
                  className="no-print absolute left-0.5 flex h-5 w-5 items-center justify-center rounded opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-black/15"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  id={`floor-defeats-${floor.floor}`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  aria-label={`${FLOOR_ORDINALS[idx]} floor defeats`}
                  value={floor.defeats === 0 ? "" : floor.defeats}
                  placeholder="0"
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    const parsed = raw === "" ? 0 : Math.max(0, parseInt(raw, 10) || 0);
                    updateFloor(floor.floor, { defeats: parsed });
                  }}
                  className="dcc-input tabular-nums h-11 w-full px-3 text-center text-base font-bold"
                  style={{
                    color:
                      floor.defeats > 0
                        ? "var(--accent-crimson)"
                        : "var(--text-primary)",
                  }}
                />
                <button
                  type="button"
                  title="Increase defeats"
                  aria-label={`Increase ${FLOOR_ORDINALS[idx]} floor defeats`}
                  onClick={() =>
                    updateFloor(floor.floor, { defeats: floor.defeats + 1 })
                  }
                  className="no-print absolute right-0.5 flex h-5 w-5 items-center justify-center rounded opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-black/15"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================
          Party Name | Difficulty | XP Bar
         ================================================================ */}
      <div className="dcc-grid-border mb-4 grid grid-cols-1 border-2 sm:grid-cols-12">
        <div className="dcc-grid-border flex flex-col border-b-2 sm:col-span-6 sm:border-r-2 sm:border-b-0">
          <label
            htmlFor="party-name-input"
            className="px-2.5 pt-1 text-[11px] font-bold tracking-wide"
            style={{ color: "var(--text-secondary)" }}
          >
            Party Name
          </label>
          <input
            id="party-name-input"
            type="text"
            value={campaign.party_name}
            placeholder="e.g. Royal Court of Princess Donut"
            onChange={(e) =>
              onChange((prev) => ({ ...prev, party_name: e.target.value }))
            }
            className="dcc-input px-2.5 pt-0.5 pb-2 text-base font-bold"
          />
        </div>

        <div className="dcc-grid-border flex flex-col border-b-2 sm:col-span-3 sm:border-r-2 sm:border-b-0">
          <label
            htmlFor="difficulty-input"
            className="px-2.5 pt-1 text-[11px] font-bold tracking-wide"
            style={{ color: "var(--text-secondary)" }}
          >
            Difficulty
          </label>
          <DifficultySelect
            id="difficulty-input"
            value={campaign.difficulty}
            variant="sheet"
            onChange={(nextDifficulty) =>
              onChange((prev) => ({ ...prev, difficulty: nextDifficulty }))
            }
          />
        </div>

        <div className="flex flex-col sm:col-span-3">
          <label
            htmlFor="party-xp-input"
            className="px-2.5 pt-1 text-[11px] font-bold tracking-wide"
            style={{ color: "var(--text-secondary)" }}
          >
            XP
          </label>
          <div className="flex items-center gap-1 px-2 pt-0.5 pb-1.5">
            <button
              type="button"
              aria-label="Decrease XP"
              onClick={() =>
                onChange((prev) => ({ ...prev, xp: prev.xp - 1 }))
              }
              className="no-print flex h-7 w-7 shrink-0 items-center justify-center rounded border transition-colors hover:opacity-80"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface-alt)",
              }}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              id="party-xp-input"
              type="number"
              inputMode="numeric"
              value={campaign.xp}
              onChange={(e) => {
                const raw = e.target.value.trim();
                onChange((prev) => ({
                  ...prev,
                  xp: raw === "" ? 0 : parseInt(raw, 10) || 0,
                }));
              }}
              className="dcc-input tabular-nums w-full py-0.5 text-center text-lg font-extrabold"
              style={{ color: "var(--accent-amber)" }}
            />
            <button
              type="button"
              aria-label="Increase XP"
              onClick={() =>
                onChange((prev) => ({ ...prev, xp: prev.xp + 1 }))
              }
              className="no-print flex h-7 w-7 shrink-0 items-center justify-center rounded border transition-colors hover:opacity-80"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface-alt)",
              }}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================
          Player 1 & Player 2 Profile Cards
         ================================================================ */}
      <div
        className={`dcc-grid-border mb-4 grid grid-cols-1 border-2 ${
          visiblePlayers.length === 2 ? "md:grid-cols-2" : ""
        }`}
      >
        {visiblePlayers.map((player, idx) => (
          <div
            key={player.slot}
            className={
              idx === 0 && visiblePlayers.length === 2
                ? "dcc-grid-border border-b-2 md:border-r-2 md:border-b-0"
                : ""
            }
          >
            {/* Dark header band */}
            <div className="dcc-sheet-band flex items-center justify-between px-3 py-1.5">
              <span className="text-sm font-bold tracking-wide">
                Player {player.slot}
              </span>
              {(player.player_name || player.crawler) && (
                <span className="no-print truncate pl-2 text-xs font-medium opacity-85">
                  {[(player.player_name ?? "").trim(), (player.crawler ?? "").trim()]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </div>

            {/* Player Name & Crawler */}
            <div className="dcc-grid-border grid grid-cols-1 border-b sm:grid-cols-2">
              <div className="dcc-grid-border flex flex-col border-b sm:border-r sm:border-b-0">
                <label
                  htmlFor={`p${player.slot}-player-name`}
                  className="px-2.5 pt-1 text-[11px] font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Player Name
                </label>
                <input
                  id={`p${player.slot}-player-name`}
                  type="text"
                  value={player.player_name ?? ""}
                  placeholder={`Player ${player.slot} name`}
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      player_name: e.target.value,
                    }))
                  }
                  className="dcc-input px-2.5 pt-0.5 pb-1.5 text-sm font-semibold"
                />
              </div>

              <div className="flex flex-col">
                <label
                  htmlFor={`p${player.slot}-crawler`}
                  className="px-2.5 pt-1 text-[11px] font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Crawler
                </label>
                <CrawlerSelect
                  id={`p${player.slot}-crawler`}
                  value={player.crawler}
                  variant="sheet"
                  onChange={(nextCrawler) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      crawler: nextCrawler,
                    }))
                  }
                />
              </div>
            </div>

            {/* Race */}
            <div className="dcc-grid-border flex flex-col border-b">
              <label
                htmlFor={`p${player.slot}-race`}
                className="px-2.5 pt-1 text-[11px] font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Race
              </label>
              <input
                id={`p${player.slot}-race`}
                type="text"
                value={player.race}
                placeholder="Unlocked after Floor 2"
                onChange={(e) =>
                  updatePlayer(player.slot, (p) => ({
                    ...p,
                    race: e.target.value,
                  }))
                }
                className="dcc-input px-2.5 pt-0.5 pb-1.5 text-sm font-medium"
              />
            </div>

            {/* Class */}
            <div className="dcc-grid-border flex flex-col border-b">
              <label
                htmlFor={`p${player.slot}-class`}
                className="px-2.5 pt-1 text-[11px] font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Class
              </label>
              <input
                id={`p${player.slot}-class`}
                type="text"
                value={player.crawler_class}
                placeholder="Unlocked after Floor 2"
                onChange={(e) =>
                  updatePlayer(player.slot, (p) => ({
                    ...p,
                    crawler_class: e.target.value,
                  }))
                }
                className="dcc-input px-2.5 pt-0.5 pb-1.5 text-sm font-medium"
              />
            </div>

            {/* Starting Health | Starting Mana | Starting Gold */}
            <div className="grid grid-cols-3">
              <div className="dcc-grid-border flex flex-col border-r">
                <label
                  htmlFor={`p${player.slot}-health`}
                  className="px-2 pt-1 text-[11px] leading-tight font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Starting
                  <br />
                  Health
                </label>
                <input
                  id={`p${player.slot}-health`}
                  type="text"
                  inputMode="numeric"
                  value={player.starting_health}
                  placeholder="—"
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      starting_health: e.target.value,
                    }))
                  }
                  className="dcc-input tabular-nums px-2 py-1.5 text-base font-bold"
                  style={{ color: "var(--accent-emerald)" }}
                />
              </div>

              <div className="dcc-grid-border flex flex-col border-r">
                <label
                  htmlFor={`p${player.slot}-mana`}
                  className="px-2 pt-1 text-[11px] leading-tight font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Starting
                  <br />
                  Mana
                </label>
                <input
                  id={`p${player.slot}-mana`}
                  type="text"
                  inputMode="numeric"
                  value={player.starting_mana}
                  placeholder="—"
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      starting_mana: e.target.value,
                    }))
                  }
                  className="dcc-input tabular-nums px-2 py-1.5 text-base font-bold"
                  style={{ color: "var(--accent-cyan)" }}
                />
              </div>

              <div className="flex flex-col">
                <label
                  htmlFor={`p${player.slot}-gold`}
                  className="px-2 pt-1 text-[11px] leading-tight font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Starting
                  <br />
                  Gold
                </label>
                <input
                  id={`p${player.slot}-gold`}
                  type="text"
                  inputMode="numeric"
                  value={player.starting_gold}
                  placeholder="—"
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      starting_gold: e.target.value,
                    }))
                  }
                  className="dcc-input tabular-nums px-2 py-1.5 text-base font-bold"
                  style={{ color: "var(--accent-amber)" }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ================================================================
          Deck List Instructions (Verbatim from Side A)
         ================================================================ */}
      <p
        className="mb-2.5 text-xs leading-snug sm:text-[13px]"
        style={{ color: "var(--text-secondary)" }}
      >
        Record your deck list and update it after each session. If you eliminate
        a card, cross it out. If you upgrade a card, write the name of the
        upgrade next to it. If you add a card, write its name in one of the
        blanks.
      </p>

      {/* ================================================================
          Player 1 — Deck List & Player 2 — Deck List
         ================================================================ */}
      <div
        className={`dcc-grid-border grid grid-cols-1 border-2 ${
          visiblePlayers.length === 2 ? "md:grid-cols-2" : ""
        }`}
      >
        {visiblePlayers.map((player, pIdx) => {
          const activeCards = player.deck.filter(
            (c) => !c.eliminated && (c.kind !== "added" || c.name.trim() !== "")
          ).length;
          const checkedCards = player.deck.filter((c) => c.checked).length;

          return (
            <div
              key={`deck-${player.slot}`}
              className={
                pIdx === 0 && visiblePlayers.length === 2
                  ? "dcc-grid-border flex flex-col border-b-2 md:border-r-2 md:border-b-0"
                  : "flex flex-col"
              }
            >
              {/* Header Band */}
              <div className="dcc-sheet-band flex items-center justify-between px-3 py-1.5">
                <span className="text-sm font-bold tracking-wide">
                  Player {player.slot} — Deck List
                </span>
                <span className="no-print text-[11px] font-medium opacity-80 tabular-nums">
                  {activeCards} active · {checkedCards} ✓
                </span>
              </div>

              {/* Deck Rows */}
              <div className="flex-1">
                {player.deck.map((card, cardIdx) => {
                  const isCanonicalRow = cardIdx < 14;
                  const isItalicPlaceholder =
                    card.name.trim() === "" ||
                    card.kind === "starting";

                  return (
                    <div
                      key={card.id}
                      className="dcc-grid-border group flex items-stretch border-b transition-colors"
                      style={{
                        backgroundColor: card.eliminated
                          ? "var(--accent-crimson-soft)"
                          : card.checked
                            ? "var(--accent-cyan-soft)"
                            : undefined,
                      }}
                    >
                      {/* Left Starting-Hand Checkmark Box */}
                      <button
                        type="button"
                        onClick={() =>
                          updateCard(player.slot, card.id, {
                            checked: !card.checked,
                          })
                        }
                        title={
                          card.checked
                            ? "Starting-hand checkmark active (click to remove)"
                            : "Mark card for starting hand (Side B 5 XP benefit)"
                        }
                        aria-label={`Toggle starting hand checkmark for ${cardDisplayLabel(card)}`}
                        aria-pressed={card.checked}
                        className="dcc-grid-border flex w-9 shrink-0 items-center justify-center border-r transition-colors hover:bg-black/10"
                      >
                        {card.checked && (
                          <Check
                            className="h-4 w-4 stroke-[3]"
                            style={{ color: "var(--accent-cyan)" }}
                          />
                        )}
                      </button>

                      {/* Card Name + Upgrade Inline Editor */}
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1">
                        {/* Mastered Badge */}
                        {(card.kind === "mastered_l1" ||
                          card.kind === "mastered_l2") && (
                          <span
                            className="shrink-0 rounded px-1 py-0.5 text-[10px] font-extrabold uppercase"
                            style={{
                              backgroundColor: "var(--accent-amber-soft)",
                              color: "var(--accent-amber)",
                            }}
                          >
                            {card.kind === "mastered_l1" ? "L1" : "L2"}
                          </span>
                        )}

                        <input
                          type="text"
                          aria-label={`Player ${player.slot} card ${cardIdx + 1} name`}
                          value={card.name}
                          placeholder={card.default_label}
                          onChange={(e) =>
                            updateCard(player.slot, card.id, {
                              name: e.target.value,
                            })
                          }
                          className={`dcc-input min-w-0 flex-1 px-1 py-0.5 text-sm ${
                            isItalicPlaceholder ? "italic" : "font-medium"
                          } ${
                            card.eliminated
                              ? "line-through decoration-2 opacity-60"
                              : ""
                          }`}
                          style={
                            card.eliminated
                              ? { textDecorationColor: "var(--accent-crimson)" }
                              : undefined
                          }
                        />

                        {/* Upgrade Notes right next to card name */}
                        <input
                          type="text"
                          aria-label={`Upgrades on ${cardDisplayLabel(card)}`}
                          value={card.upgrades}
                          placeholder="+ upgrade"
                          onChange={(e) =>
                            updateCard(player.slot, card.id, {
                              upgrades: e.target.value,
                            })
                          }
                          className={`dcc-input w-28 shrink-0 rounded px-1.5 py-0.5 text-right text-xs font-medium sm:w-36 ${
                            card.upgrades.trim() === ""
                              ? "opacity-45 group-hover:opacity-100 focus:opacity-100 print:opacity-0"
                              : ""
                          }`}
                          style={{
                            color:
                              card.upgrades.trim() !== ""
                                ? "var(--accent-amber)"
                                : "var(--text-muted)",
                          }}
                        />

                        {/* Cross Out / Eliminate Hourglass Toggle */}
                        <button
                          type="button"
                          onClick={() =>
                            updateCard(player.slot, card.id, {
                              eliminated: !card.eliminated,
                            })
                          }
                          title={
                            card.eliminated
                              ? "Restore card (remove cross-out)"
                              : "Eliminate / cross out card"
                          }
                          aria-label={
                            card.eliminated
                              ? `Restore ${cardDisplayLabel(card)}`
                              : `Eliminate ${cardDisplayLabel(card)}`
                          }
                          aria-pressed={card.eliminated}
                          className={`no-print flex h-6 w-6 shrink-0 items-center justify-center rounded transition-all ${
                            card.eliminated
                              ? "opacity-100"
                              : "opacity-35 hover:opacity-100"
                          }`}
                          style={{
                            color: card.eliminated
                              ? "var(--accent-crimson)"
                              : "var(--text-secondary)",
                          }}
                        >
                          <EliminateIcon className="h-3.5 w-3.5" />
                        </button>

                        {/* Delete custom added rows (>14) */}
                        {!isCanonicalRow && (
                          <button
                            type="button"
                            onClick={() => removeCardRow(player.slot, card.id)}
                            title="Remove added card row"
                            aria-label="Remove added card row"
                            className="no-print flex h-6 w-6 shrink-0 items-center justify-center rounded opacity-50 transition-opacity hover:opacity-100"
                            style={{ color: "var(--accent-crimson)" }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add extra card slot button */}
              <div
                className="no-print dcc-grid-border border-b px-2.5 py-1.5"
                style={{ backgroundColor: "var(--bg-surface-alt)" }}
              >
                <button
                  type="button"
                  onClick={() => addCardRow(player.slot)}
                  className="flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-80"
                  style={{ color: "var(--accent-cyan)" }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Card Slot
                </button>
              </div>

              {/* Signature Card (level 1) */}
              <div className="dcc-grid-border flex flex-wrap items-center gap-1.5 border-b px-2.5 py-1.5 sm:flex-nowrap">
                <label
                  htmlFor={`p${player.slot}-sig-l1`}
                  className="shrink-0 text-xs font-bold whitespace-nowrap"
                >
                  Signature Card (level 1):
                </label>
                <input
                  id={`p${player.slot}-sig-l1`}
                  type="text"
                  value={player.signature_card_l1}
                  placeholder="Card name"
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      signature_card_l1: e.target.value,
                    }))
                  }
                  className="dcc-input min-w-0 flex-1 px-1 py-0.5 text-sm font-semibold"
                />
                <input
                  type="text"
                  aria-label={`Player ${player.slot} Signature Card Level 1 upgrades`}
                  value={player.signature_card_l1_upgrades}
                  placeholder="+ upgrade"
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      signature_card_l1_upgrades: e.target.value,
                    }))
                  }
                  className={`dcc-input w-24 shrink-0 px-1 py-0.5 text-right text-xs font-medium ${
                    player.signature_card_l1_upgrades.trim() === ""
                      ? "opacity-45 hover:opacity-100 focus:opacity-100 print:opacity-0"
                      : ""
                  }`}
                  style={{ color: "var(--accent-amber)" }}
                />
              </div>

              {/* Signature Card (level 2) */}
              <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 sm:flex-nowrap">
                <label
                  htmlFor={`p${player.slot}-sig-l2`}
                  className="shrink-0 text-xs font-bold whitespace-nowrap"
                >
                  Signature Card (level 2):
                </label>
                <input
                  id={`p${player.slot}-sig-l2`}
                  type="text"
                  value={player.signature_card_l2}
                  placeholder="Card name"
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      signature_card_l2: e.target.value,
                    }))
                  }
                  className="dcc-input min-w-0 flex-1 px-1 py-0.5 text-sm font-semibold"
                />
                <input
                  type="text"
                  aria-label={`Player ${player.slot} Signature Card Level 2 upgrades`}
                  value={player.signature_card_l2_upgrades}
                  placeholder="+ upgrade"
                  onChange={(e) =>
                    updatePlayer(player.slot, (p) => ({
                      ...p,
                      signature_card_l2_upgrades: e.target.value,
                    }))
                  }
                  className={`dcc-input w-24 shrink-0 px-1 py-0.5 text-right text-xs font-medium ${
                    player.signature_card_l2_upgrades.trim() === ""
                      ? "opacity-45 hover:opacity-100 focus:opacity-100 print:opacity-0"
                      : ""
                  }`}
                  style={{ color: "var(--accent-amber)" }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </SheetFrame>
  );
}
