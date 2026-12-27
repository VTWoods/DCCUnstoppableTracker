import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import {
  FLOOR_ORDINALS,
  cardDisplayLabel,
  createClientId,
  type AchievementEntry,
  type AchievementOwner,
  type BenefitsSheet,
  type CampaignComputedSummary,
  type CampaignDetail,
  type UpgradePurchase,
  type UpgradeTier,
} from "../types/campaign";
import { EliminateIcon, UpgradeCostIcon } from "./GameIcons";
import { SheetFrame } from "./SheetFrame";

interface CampaignSheetSideBProps {
  campaign: CampaignDetail;
  summary: CampaignComputedSummary;
  onChange: (updater: (prev: CampaignDetail) => CampaignDetail) => void;
}

type CircleBenefitKey =
  | "eliminate_starting"
  | "master_level_1"
  | "master_level_2"
  | "starting_hand_check";

interface CircleModalState {
  benefitKey: CircleBenefitKey;
  playerSlot: 1 | 2;
  circleIdx: number;
  currentlyFilled: boolean;
}

interface UpgradeModalState {
  tier: UpgradeTier;
  playerSlot: 1 | 2;
}

const CIRCLE_META: Record<
  CircleBenefitKey,
  { title: string; cost: number; hint: string }
> = {
  eliminate_starting: {
    title: "Permanently Eliminate Starting (Level 0) Card",
    cost: 5,
    hint: "Cross out one Starting (Level 0) card in this player's deck on Side A.",
  },
  master_level_1: {
    title: "Master a Level 1 Card",
    cost: 4,
    hint: "Record the Level 1 card on Side A (do not keep any upgrades on it).",
  },
  master_level_2: {
    title: "Master a Level 2 Card",
    cost: 8,
    hint: "Record the Level 2 card on Side A (do not keep any upgrades on it).",
  },
  starting_hand_check: {
    title: "Add Starting-Hand Checkmark",
    cost: 5,
    hint: "Check any card on Side A to add it to your hand before drawing your starting hand.",
  },
};

export function CampaignSheetSideB({
  campaign,
  summary,
  onChange,
}: CampaignSheetSideBProps) {
  const isTwoPlayer = campaign.player_count === 2;
  const achInputRef = useRef<HTMLInputElement | null>(null);

  // Smart Assist circle purchase modal state
  const [circleModal, setCircleModal] = useState<CircleModalState | null>(null);
  const [deductXp, setDeductXp] = useState(true);
  const [selectedCardId, setSelectedCardId] = useState<string>("");
  const [masteredCardName, setMasteredCardName] = useState("");

  // Unlimited upgrade purchase modal state
  const [upgradeModal, setUpgradeModal] = useState<UpgradeModalState | null>(
    null
  );
  const [upgCardId, setUpgCardId] = useState<string>("");
  const [upgCustomCardLabel, setUpgCustomCardLabel] = useState<string>("");
  const [upgName, setUpgName] = useState("");
  const [upgCostX, setUpgCostX] = useState(1);
  const [upgFloor, setUpgFloor] = useState<number>(summary.current_floor);
  const [upgDeductXp, setUpgDeductXp] = useState(true);
  const [upgApplyToDeck, setUpgApplyToDeck] = useState(true);

  // Quick-add achievement form state
  const [achTitle, setAchTitle] = useState("");
  const [achXp, setAchXp] = useState<string>("1");
  const [achFloor, setAchFloor] = useState<string>(
    String(summary.current_floor)
  );
  const [achPlayer, setAchPlayer] = useState<AchievementOwner>("party");
  const [achAddToAvailableXp, setAchAddToAvailableXp] = useState(true);

  const existingAchievementTitles = useMemo(
    () =>
      new Set(
        campaign.achievements.map((a) => a.title.trim().toLowerCase())
      ),
    [campaign.achievements]
  );

  const isDuplicateAchievement =
    achTitle.trim().length > 0 &&
    existingAchievementTitles.has(achTitle.trim().toLowerCase());

  const playerLabel = (slot: 1 | 2) => {
    const p = campaign.players[slot - 1];
    const parts = [p?.player_name?.trim(), p?.crawler?.trim()].filter(Boolean);
    return parts.length > 0 ? `P${slot} (${parts.join(" — ")})` : `Player ${slot}`;
  };

  const setCircleValue = (
    benefitKey: CircleBenefitKey,
    playerSlot: 1 | 2,
    circleIdx: number,
    filled: boolean,
    xpDelta = 0,
    deckMutator?: (prev: CampaignDetail) => CampaignDetail["players"]
  ) => {
    onChange((prev) => {
      const pKey = playerSlot === 1 ? "p1" : "p2";
      const nextCircles = [...prev.benefits[benefitKey][pKey]];
      nextCircles[circleIdx] = filled;
      const nextBenefits: BenefitsSheet = {
        ...prev.benefits,
        [benefitKey]: {
          ...prev.benefits[benefitKey],
          [pKey]: nextCircles,
        },
      };
      return {
        ...prev,
        xp: prev.xp + xpDelta,
        benefits: nextBenefits,
        players: deckMutator ? deckMutator(prev) : prev.players,
      };
    });
  };

  const handleCircleClick = (
    benefitKey: CircleBenefitKey,
    playerSlot: 1 | 2,
    circleIdx: number
  ) => {
    const pKey = playerSlot === 1 ? "p1" : "p2";
    const currentlyFilled = Boolean(
      campaign.benefits[benefitKey][pKey][circleIdx]
    );

    if (!campaign.smart_assist) {
      setCircleValue(benefitKey, playerSlot, circleIdx, !currentlyFilled);
      return;
    }

    // Smart Assist modal setup
    setDeductXp(true);
    setMasteredCardName("");
    const player = campaign.players[playerSlot - 1];
    if (benefitKey === "eliminate_starting") {
      const candidate = player.deck.find(
        (c) => c.kind === "starting" && !c.eliminated
      );
      setSelectedCardId(candidate?.id ?? "");
    } else if (benefitKey === "starting_hand_check") {
      const candidate = player.deck.find((c) => !c.eliminated && !c.checked);
      setSelectedCardId(candidate?.id ?? "");
    } else {
      setSelectedCardId("");
    }

    setCircleModal({ benefitKey, playerSlot, circleIdx, currentlyFilled });
  };

  const confirmCircleModal = (justToggle: boolean) => {
    if (!circleModal) return;
    const { benefitKey, playerSlot, circleIdx, currentlyFilled } = circleModal;
    const meta = CIRCLE_META[benefitKey];

    if (justToggle) {
      setCircleValue(benefitKey, playerSlot, circleIdx, !currentlyFilled);
      setCircleModal(null);
      return;
    }

    if (currentlyFilled) {
      const refund = deductXp ? meta.cost : 0;
      setCircleValue(benefitKey, playerSlot, circleIdx, false, refund);
      setCircleModal(null);
      return;
    }

    const xpDelta = deductXp ? -meta.cost : 0;
    let deckMutator: ((prev: CampaignDetail) => CampaignDetail["players"]) | undefined;

    if (benefitKey === "eliminate_starting" && selectedCardId) {
      deckMutator = (prev) =>
        prev.players.map((p) =>
          p.slot === playerSlot
            ? {
                ...p,
                deck: p.deck.map((c) =>
                  c.id === selectedCardId ? { ...c, eliminated: true } : c
                ),
              }
            : p
        );
    } else if (
      (benefitKey === "master_level_1" || benefitKey === "master_level_2") &&
      masteredCardName.trim()
    ) {
      const newKind =
        benefitKey === "master_level_1" ? "mastered_l1" : "mastered_l2";
      const cleanName = masteredCardName.trim();
      deckMutator = (prev) =>
        prev.players.map((p) => {
          if (p.slot !== playerSlot) return p;
          const emptyBlankIdx = p.deck.findIndex(
            (c) =>
              c.kind === "added" &&
              c.name.trim() === "" &&
              !c.eliminated
          );
          if (emptyBlankIdx >= 0) {
            return {
              ...p,
              deck: p.deck.map((c, idx) =>
                idx === emptyBlankIdx
                  ? { ...c, name: cleanName, kind: newKind, upgrades: "" }
                  : c
              ),
            };
          }
          return {
            ...p,
            deck: [
              ...p.deck,
              {
                id: createClientId(`p${playerSlot}_master`),
                default_label: "???",
                name: cleanName,
                kind: newKind,
                checked: false,
                eliminated: false,
                upgrades: "",
              },
            ],
          };
        });
    } else if (benefitKey === "starting_hand_check" && selectedCardId) {
      deckMutator = (prev) =>
        prev.players.map((p) =>
          p.slot === playerSlot
            ? {
                ...p,
                deck: p.deck.map((c) =>
                  c.id === selectedCardId ? { ...c, checked: true } : c
                ),
              }
            : p
        );
    }

    setCircleValue(benefitKey, playerSlot, circleIdx, true, xpDelta, deckMutator);
    setCircleModal(null);
  };

  const openUpgradeModal = (tier: UpgradeTier, playerSlot: 1 | 2) => {
    const player = campaign.players[playerSlot - 1];
    const preferred = player.deck.find((c) =>
      tier === "basic"
        ? c.kind === "starting" && !c.eliminated
        : c.kind !== "starting" && !c.eliminated
    );
    setUpgCardId(preferred?.id ?? "__custom__");
    setUpgCustomCardLabel("");
    setUpgName("");
    setUpgCostX(1);
    setUpgFloor(summary.current_floor);
    setUpgDeductXp(campaign.smart_assist);
    setUpgApplyToDeck(campaign.smart_assist);
    setUpgradeModal({ tier, playerSlot });
  };

  const confirmUpgradePurchase = () => {
    if (!upgradeModal) return;
    const { tier, playerSlot } = upgradeModal;
    const cleanUpgrade = upgName.trim();
    if (!cleanUpgrade) return;

    const xpSpent = upgCostX + (tier === "basic" ? 1 : 3);
    const player = campaign.players[playerSlot - 1];
    const targetCard =
      upgCardId !== "__custom__" &&
      upgCardId !== "__sig_l1__" &&
      upgCardId !== "__sig_l2__"
        ? player.deck.find((c) => c.id === upgCardId)
        : undefined;

    let cardLabel = upgCustomCardLabel.trim() || "Deck Card";
    if (targetCard) {
      cardLabel = cardDisplayLabel(targetCard);
    } else if (upgCardId === "__sig_l1__") {
      cardLabel = player.signature_card_l1.trim() || "Signature Card (level 1)";
    } else if (upgCardId === "__sig_l2__") {
      cardLabel = player.signature_card_l2.trim() || "Signature Card (level 2)";
    }

    const entry: UpgradePurchase = {
      id: createClientId("upg"),
      player_slot: playerSlot,
      tier,
      card_id: targetCard?.id ?? null,
      card_label: cardLabel,
      upgrade_name: cleanUpgrade,
      upgrade_cost_x: upgCostX,
      xp_spent: xpSpent,
      floor: upgFloor,
      created_at: new Date().toISOString(),
    };

    onChange((prev) => {
      const nextPlayers = upgApplyToDeck
        ? prev.players.map((p) => {
            if (p.slot !== playerSlot) return p;
            if (upgCardId === "__sig_l1__") {
              const joined = p.signature_card_l1_upgrades.trim()
                ? `${p.signature_card_l1_upgrades.trim()}, ${cleanUpgrade}`
                : cleanUpgrade;
              return { ...p, signature_card_l1_upgrades: joined };
            }
            if (upgCardId === "__sig_l2__") {
              const joined = p.signature_card_l2_upgrades.trim()
                ? `${p.signature_card_l2_upgrades.trim()}, ${cleanUpgrade}`
                : cleanUpgrade;
              return { ...p, signature_card_l2_upgrades: joined };
            }
            if (!targetCard) return p;
            return {
              ...p,
              deck: p.deck.map((c) => {
                if (c.id !== targetCard.id) return c;
                const joined = c.upgrades.trim()
                  ? `${c.upgrades.trim()}, ${cleanUpgrade}`
                  : cleanUpgrade;
                return { ...c, upgrades: joined };
              }),
            };
          })
        : prev.players;

      return {
        ...prev,
        xp: upgDeductXp ? prev.xp - xpSpent : prev.xp,
        players: nextPlayers,
        benefits: {
          ...prev.benefits,
          upgrade_purchases: [...prev.benefits.upgrade_purchases, entry],
        },
      };
    });

    setUpgradeModal(null);
  };

  const removeUpgradePurchase = (purchase: UpgradePurchase) => {
    onChange((prev) => ({
      ...prev,
      benefits: {
        ...prev.benefits,
        upgrade_purchases: prev.benefits.upgrade_purchases.filter(
          (u) => u.id !== purchase.id
        ),
      },
    }));
  };

  const handleAddAchievement = (e: React.FormEvent) => {
    e.preventDefault();
    const title = achTitle.trim();
    if (!title) return;
    const parsedXp =
      achXp.trim() === "" ? null : Math.max(0, parseInt(achXp.trim(), 10) || 0);
    const parsedFloor = achFloor === "" ? null : parseInt(achFloor, 10);

    const entry: AchievementEntry = {
      id: createClientId("ach"),
      title,
      xp: parsedXp,
      floor: parsedFloor,
      player: achPlayer,
      notes: "",
      created_at: new Date().toISOString(),
    };

    onChange((prev) => ({
      ...prev,
      xp:
        prev.smart_assist && achAddToAvailableXp && parsedXp
          ? prev.xp + parsedXp
          : prev.xp,
      achievements: [...prev.achievements, entry],
    }));

    setAchTitle("");
    setAchXp("1");
  };

  const updateAchievement = (
    id: string,
    patch: Partial<AchievementEntry>
  ) => {
    onChange((prev) => ({
      ...prev,
      achievements: prev.achievements.map((a) =>
        a.id === id ? { ...a, ...patch } : a
      ),
    }));
  };

  const removeAchievement = (id: string) => {
    onChange((prev) => ({
      ...prev,
      achievements: prev.achievements.filter((a) => a.id !== id),
    }));
  };

  const countUpgrades = (tier: UpgradeTier, slot: 1 | 2) =>
    campaign.benefits.upgrade_purchases.filter(
      (u) => u.tier === tier && u.player_slot === slot
    ).length;

  const renderCircleButtons = (
    benefitKey: CircleBenefitKey,
    playerSlot: 1 | 2
  ) => {
    const pKey = playerSlot === 1 ? "p1" : "p2";
    const circles = campaign.benefits[benefitKey][pKey];
    return (
      <div className="flex items-center justify-center gap-1.5">
        <span className="text-xs font-bold select-none">P{playerSlot}:</span>
        <div className="flex items-center gap-1.5">
          {circles.map((filled, idx) => (
            <button
              key={`${benefitKey}-${pKey}-${idx}`}
              type="button"
              onClick={() => handleCircleClick(benefitKey, playerSlot, idx)}
              aria-label={`Player ${playerSlot} ${CIRCLE_META[benefitKey].title} circle ${idx + 1} (${filled ? "purchased" : "available"})`}
              aria-pressed={filled}
              className="group relative flex h-6 w-6 items-center justify-center rounded-full border-2 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2"
              style={{
                borderColor: "var(--circle-stroke)",
                backgroundColor: filled ? "var(--circle-fill)" : "transparent",
              }}
            >
              {filled && (
                <span className="h-2 w-2 rounded-full bg-white/90 print:bg-black" />
              )}
            </button>
          ))}
        </div>
      </div>
    );
  };

  // Match the physical sheet's 28 ruled achievement lines (14 left, 14 right)
  const totalAchievementSlots = Math.max(
    28,
    Math.ceil(campaign.achievements.length / 2) * 2
  );
  const halfSlots = totalAchievementSlots / 2;
  const leftAchSlots = Array.from({ length: halfSlots }, (_, idx) => ({
    slotIndex: idx,
    entry: campaign.achievements[idx] ?? null,
  }));
  const rightAchSlots = Array.from({ length: halfSlots }, (_, idx) => ({
    slotIndex: idx + halfSlots,
    entry: campaign.achievements[idx + halfSlots] ?? null,
  }));

  return (
    <>
      <SheetFrame
        title="CAMPAIGN SHEET (SIDE B)"
        subtitle="After completing a floor, you may spend XP to purchase benefits. Most benefits can only be purchased once or twice by each player. Track this by filling one circle in the chart below with each purchase."
        sideBadge="XP BENEFITS & SYSTEM ACHIEVEMENTS"
      >
        {/* ================================================================
            Benefits Purchase Table (Exact 6 rows matching Side B)
           ================================================================ */}
        <div className="mb-5 overflow-x-auto">
          <table className="dcc-grid-border w-full min-w-[600px] border-collapse border-2 text-left text-sm">
            <thead>
              <tr
                className="dcc-grid-border border-b-2"
                style={{ backgroundColor: "var(--bg-surface-alt)" }}
              >
                <th className="dcc-grid-border w-20 border-r-2 px-2.5 py-2 text-center text-xs font-extrabold tracking-wide uppercase">
                  XP Cost
                </th>
                <th
                  colSpan={isTwoPlayer ? 2 : 1}
                  className="dcc-grid-border border-r-2 px-2.5 py-2 text-center text-xs font-extrabold tracking-wide uppercase"
                >
                  Purchases Available
                </th>
                <th className="px-3 py-2 text-xs font-extrabold tracking-wide uppercase">
                  Benefit Effect
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1: 5 XP — Permanently Eliminate starting card */}
              <tr className="dcc-grid-border border-b">
                <td className="dcc-grid-border tabular-nums border-r-2 px-2 py-2.5 text-center font-extrabold">
                  5
                </td>
                <td className="dcc-grid-border w-24 border-r px-2 py-2.5">
                  {renderCircleButtons("eliminate_starting", 1)}
                </td>
                {isTwoPlayer && (
                  <td className="dcc-grid-border w-24 border-r-2 px-2 py-2.5">
                    {renderCircleButtons("eliminate_starting", 2)}
                  </td>
                )}
                <td className="px-3 py-2.5 text-xs leading-snug sm:text-sm">
                  Permanently{" "}
                  <EliminateIcon className="mx-0.5 inline-block h-4 w-4 align-text-bottom" />{" "}
                  one of your Starting (level 0) cards.
                </td>
              </tr>

              {/* Row 2: 4 XP — Master Level 1 Card */}
              <tr className="dcc-grid-border border-b">
                <td className="dcc-grid-border tabular-nums border-r-2 px-2 py-2.5 text-center font-extrabold">
                  4
                </td>
                <td className="dcc-grid-border border-r px-2 py-2.5">
                  {renderCircleButtons("master_level_1", 1)}
                </td>
                {isTwoPlayer && (
                  <td className="dcc-grid-border border-r-2 px-2 py-2.5">
                    {renderCircleButtons("master_level_1", 2)}
                  </td>
                )}
                <td className="px-3 py-2.5 text-xs leading-snug sm:text-sm">
                  <strong className="font-bold">Master a Card:</strong> Keep a
                  Level 1 Card in your deck - record it on your party sheet. Do
                  not keep any upgrades on it.
                </td>
              </tr>

              {/* Row 3: 8 XP — Master Level 2 Card */}
              <tr className="dcc-grid-border border-b">
                <td className="dcc-grid-border tabular-nums border-r-2 px-2 py-2.5 text-center font-extrabold">
                  8
                </td>
                <td className="dcc-grid-border border-r px-2 py-2.5">
                  {renderCircleButtons("master_level_2", 1)}
                </td>
                {isTwoPlayer && (
                  <td className="dcc-grid-border border-r-2 px-2 py-2.5">
                    {renderCircleButtons("master_level_2", 2)}
                  </td>
                )}
                <td className="px-3 py-2.5 text-xs leading-snug sm:text-sm">
                  <strong className="font-bold">Master a Card:</strong> Keep a
                  Level 2 Card in your deck - record it on your party sheet. Do
                  not keep any upgrades on it.
                </td>
              </tr>

              {/* Row 4: 5 XP — Starting Hand Checkmark (2 circles each) */}
              <tr className="dcc-grid-border border-b">
                <td className="dcc-grid-border tabular-nums border-r-2 px-2 py-2.5 text-center font-extrabold">
                  5
                </td>
                <td className="dcc-grid-border border-r px-2 py-2.5">
                  {renderCircleButtons("starting_hand_check", 1)}
                </td>
                {isTwoPlayer && (
                  <td className="dcc-grid-border border-r-2 px-2 py-2.5">
                    {renderCircleButtons("starting_hand_check", 2)}
                  </td>
                )}
                <td className="px-3 py-2.5 text-xs leading-snug sm:text-sm">
                  Add a checkmark to your deck list next to any card. Before you
                  draw your starting hand for each game, add that card to your
                  hand, then shuffle your deck and draw the rest of your
                  starting hand.
                </td>
              </tr>

              {/* Row 5: X+1 — Unlimited Strike / New Achievement! / Rest Upgrade */}
              <tr className="dcc-grid-border border-b">
                <td className="dcc-grid-border tabular-nums border-r-2 px-2 py-2.5 text-center font-extrabold">
                  X+1
                </td>
                <td className="dcc-grid-border border-r px-2 py-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-semibold">Unlimited</span>
                    <button
                      type="button"
                      onClick={() => openUpgradeModal("basic", 1)}
                      className="no-print inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold transition-opacity hover:opacity-85"
                      style={{
                        backgroundColor: "var(--accent-amber-soft)",
                        color: "var(--accent-amber)",
                      }}
                    >
                      <Plus className="h-3 w-3" />
                      {countUpgrades("basic", 1) > 0
                        ? `P1 (${countUpgrades("basic", 1)})`
                        : "Log P1"}
                    </button>
                  </div>
                </td>
                {isTwoPlayer && (
                  <td className="dcc-grid-border border-r-2 px-2 py-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold">Unlimited</span>
                      <button
                        type="button"
                        onClick={() => openUpgradeModal("basic", 2)}
                        className="no-print inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold transition-opacity hover:opacity-85"
                        style={{
                          backgroundColor: "var(--accent-amber-soft)",
                          color: "var(--accent-amber)",
                        }}
                      >
                        <Plus className="h-3 w-3" />
                        {countUpgrades("basic", 2) > 0
                          ? `P2 (${countUpgrades("basic", 2)})`
                          : "Log P2"}
                      </button>
                    </div>
                  </td>
                )}
                <td className="px-3 py-2.5 text-xs leading-snug sm:text-sm">
                  Choose an upgrade on a{" "}
                  <em className="italic">
                    Strike / New Achievement! / Rest
                  </em>{" "}
                  card in your deck to keep permanently. &ldquo;X&rdquo; is
                  equal to the{" "}
                  <UpgradeCostIcon className="mx-0.5 inline-block h-4 w-4 align-text-bottom" />{" "}
                  cost of that upgrade.
                </td>
              </tr>

              {/* Row 6: X+3 — Unlimited Character / Mastered Card Upgrade */}
              <tr>
                <td className="dcc-grid-border tabular-nums border-r-2 px-2 py-2.5 text-center font-extrabold">
                  X+3
                </td>
                <td className="dcc-grid-border border-r px-2 py-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-semibold">Unlimited</span>
                    <button
                      type="button"
                      onClick={() => openUpgradeModal("advanced", 1)}
                      className="no-print inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold transition-opacity hover:opacity-85"
                      style={{
                        backgroundColor: "var(--accent-cyan-soft)",
                        color: "var(--accent-cyan)",
                      }}
                    >
                      <Plus className="h-3 w-3" />
                      {countUpgrades("advanced", 1) > 0
                        ? `P1 (${countUpgrades("advanced", 1)})`
                        : "Log P1"}
                    </button>
                  </div>
                </td>
                {isTwoPlayer && (
                  <td className="dcc-grid-border border-r-2 px-2 py-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold">Unlimited</span>
                      <button
                        type="button"
                        onClick={() => openUpgradeModal("advanced", 2)}
                        className="no-print inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold transition-opacity hover:opacity-85"
                        style={{
                          backgroundColor: "var(--accent-cyan-soft)",
                          color: "var(--accent-cyan)",
                        }}
                      >
                        <Plus className="h-3 w-3" />
                        {countUpgrades("advanced", 2) > 0
                          ? `P2 (${countUpgrades("advanced", 2)})`
                          : "Log P2"}
                      </button>
                    </div>
                  </td>
                )}
                <td className="px-3 py-2.5 text-xs leading-snug sm:text-sm">
                  Choose an upgrade on a character card or mastered card in your
                  deck to keep permanently. &ldquo;X&rdquo; is equal to the{" "}
                  <UpgradeCostIcon className="mx-0.5 inline-block h-4 w-4 align-text-bottom" />{" "}
                  cost of that upgrade.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Logged Unlimited Upgrade Purchases */}
        {campaign.benefits.upgrade_purchases.length > 0 && (
          <div
            className="mb-6 rounded border p-3"
            style={{
              borderColor: "var(--border-subtle)",
              backgroundColor: "var(--bg-surface-alt)",
            }}
          >
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-extrabold tracking-wider uppercase">
                Permanent Upgrade Purchase Log ({campaign.benefits.upgrade_purchases.length})
              </h3>
              <span
                className="tabular-nums text-xs font-semibold"
                style={{ color: "var(--accent-amber)" }}
              >
                {campaign.benefits.upgrade_purchases.reduce(
                  (sum, u) => sum + u.xp_spent,
                  0
                )}{" "}
                XP logged
              </span>
            </div>
            <div className="space-y-1.5">
              {campaign.benefits.upgrade_purchases.map((upg) => (
                <div
                  key={upg.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-xs"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-sheet)",
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor:
                          upg.tier === "basic"
                            ? "var(--accent-amber-soft)"
                            : "var(--accent-cyan-soft)",
                        color:
                          upg.tier === "basic"
                            ? "var(--accent-amber)"
                            : "var(--accent-cyan)",
                      }}
                    >
                      P{upg.player_slot} · {upg.tier === "basic" ? "X+1" : "X+3"}
                    </span>
                    <span className="font-bold">{upg.upgrade_name}</span>
                    <span style={{ color: "var(--text-secondary)" }}>
                      on <strong className="font-semibold">{upg.card_label}</strong>
                    </span>
                    {upg.floor && (
                      <span
                        className="text-[11px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        ({FLOOR_ORDINALS[upg.floor - 1]} Floor)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="tabular-nums font-bold"
                      style={{ color: "var(--accent-amber)" }}
                    >
                      X={upg.upgrade_cost_x} → {upg.xp_spent} XP
                    </span>
                    <button
                      type="button"
                      onClick={() => removeUpgradePurchase(upg)}
                      title="Remove from purchase log"
                      aria-label="Remove upgrade purchase from log"
                      className="no-print rounded p-1 opacity-60 hover:opacity-100"
                      style={{ color: "var(--accent-crimson)" }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            ACHIEVEMENTS Section (Verbatim header + 2-column ruled sheet)
           ================================================================ */}
        <div className="mt-2">
          <div className="mb-3 text-center">
            <h3 className="font-sheet-title flex items-center justify-center gap-2 text-xl font-black tracking-wider uppercase sm:text-2xl">
              <Trophy
                className="no-print h-5 w-5"
                style={{ color: "var(--accent-amber)" }}
              />
              ACHIEVEMENTS
            </h3>
            <p
              className="mx-auto mt-1 max-w-xl text-xs leading-snug sm:text-[13px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Record your completed achievements here. Each achievement can only
              be completed once. Add the XP for an achievement to your campaign
              score when you complete it.
            </p>
          </div>

          {/* Quick-Add Achievement Bar (no-print) */}
          <form
            onSubmit={handleAddAchievement}
            className="no-print mb-5 rounded border p-3"
            style={{
              borderColor: "var(--border-subtle)",
              backgroundColor: "var(--bg-surface-alt)",
            }}
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="sr-only" htmlFor="new-achievement-title">
                  Achievement Name
                </label>
                <input
                  ref={achInputRef}
                  id="new-achievement-title"
                  type="text"
                  value={achTitle}
                  onChange={(e) => setAchTitle(e.target.value)}
                  placeholder="NEW ACHIEVEMENT! Enter achievement name..."
                  className="w-full rounded border px-2.5 py-2 text-sm font-medium outline-none focus:ring-2"
                  style={{
                    borderColor: isDuplicateAchievement
                      ? "var(--accent-crimson)"
                      : "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 sm:col-span-5">
                <div>
                  <label className="sr-only" htmlFor="new-achievement-xp">
                    Achievement XP
                  </label>
                  <div
                    className="flex items-center rounded border px-2"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-input)",
                    }}
                  >
                    <span
                      className="text-xs font-bold"
                      style={{ color: "var(--accent-amber)" }}
                    >
                      XP
                    </span>
                    <input
                      id="new-achievement-xp"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={achXp}
                      onChange={(e) => setAchXp(e.target.value)}
                      placeholder="0"
                      className="tabular-nums w-full bg-transparent px-1.5 py-2 text-sm font-bold outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="sr-only" htmlFor="new-achievement-floor">
                    Floor
                  </label>
                  <select
                    id="new-achievement-floor"
                    value={achFloor}
                    onChange={(e) => setAchFloor(e.target.value)}
                    className="w-full rounded border px-2 py-2 text-xs font-semibold outline-none"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <option value="">Floor —</option>
                    {FLOOR_ORDINALS.map((ord, idx) => (
                      <option key={ord} value={idx + 1}>
                        {ord} Floor
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="sr-only" htmlFor="new-achievement-owner">
                    Owner
                  </label>
                  <select
                    id="new-achievement-owner"
                    value={achPlayer}
                    onChange={(e) =>
                      setAchPlayer(e.target.value as AchievementOwner)
                    }
                    className="w-full rounded border px-2 py-2 text-xs font-semibold outline-none"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <option value="party">Party</option>
                    <option value="p1">P1</option>
                    {isTwoPlayer && <option value="p2">P2</option>}
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={!achTitle.trim()}
                  className="flex h-full w-full items-center justify-center gap-1 rounded px-3 py-2 text-xs font-extrabold tracking-wide text-white uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ backgroundColor: "var(--accent-crimson)" }}
                >
                  <Plus className="h-4 w-4" />
                  Record
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              {isDuplicateAchievement ? (
                <span
                  className="flex items-center gap-1 font-semibold"
                  style={{ color: "var(--accent-crimson)" }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Already recorded! Each achievement can only be completed once.
                </span>
              ) : (
                <span style={{ color: "var(--text-muted)" }}>
                  Total recorded: <strong>{summary.achievement_count}</strong> ·
                  Campaign Score Bonus:{" "}
                  <strong style={{ color: "var(--accent-amber)" }}>
                    +{summary.total_achievement_xp} XP
                  </strong>
                </span>
              )}

              {campaign.smart_assist && (
                <label className="flex cursor-pointer items-center gap-1.5 font-medium select-none">
                  <input
                    type="checkbox"
                    checked={achAddToAvailableXp}
                    onChange={(e) => setAchAddToAvailableXp(e.target.checked)}
                    className="h-3.5 w-3.5 accent-amber-500"
                  />
                  <span>Also add to Party XP pool</span>
                </label>
              )}
            </div>
          </form>

          {/* Two-Column Ruled Achievement Lines (28 lines matching physical Side B) */}
          <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
            {[leftAchSlots, rightAchSlots].map((column, colIdx) => (
              <div key={colIdx} className="space-y-0.5">
                {column.map(({ slotIndex, entry }) =>
                  entry ? (
                    <div
                      key={entry.id}
                      className="dcc-grid-border group flex min-h-[34px] items-center gap-1.5 border-b py-1"
                    >
                      <span
                        className="tabular-nums w-5 shrink-0 text-[10px] font-bold"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {slotIndex + 1}.
                      </span>
                      <input
                        type="text"
                        aria-label={`Achievement ${slotIndex + 1} title`}
                        value={entry.title}
                        onChange={(e) =>
                          updateAchievement(entry.id, { title: e.target.value })
                        }
                        className="dcc-input min-w-0 flex-1 px-1 py-0.5 text-sm font-semibold"
                      />
                      {entry.floor && (
                        <span
                          className="shrink-0 rounded px-1 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: "var(--bg-surface-alt)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          F{entry.floor}
                        </span>
                      )}
                      {entry.player !== "party" && (
                        <span
                          className="shrink-0 rounded px-1 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: "var(--accent-cyan-soft)",
                            color: "var(--accent-cyan)",
                          }}
                        >
                          {entry.player}
                        </span>
                      )}
                      <div
                        className="flex shrink-0 items-center rounded px-1.5 py-0.5"
                        style={{
                          backgroundColor: "var(--accent-amber-soft)",
                          color: "var(--accent-amber)",
                        }}
                      >
                        <span className="text-[11px] font-extrabold">+</span>
                        <input
                          type="number"
                          min={0}
                          aria-label={`Achievement ${slotIndex + 1} XP`}
                          value={entry.xp ?? ""}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            updateAchievement(entry.id, {
                              xp:
                                raw === ""
                                  ? null
                                  : Math.max(0, parseInt(raw, 10) || 0),
                            });
                          }}
                          className="tabular-nums w-7 bg-transparent text-center text-xs font-extrabold outline-none"
                        />
                        <span className="text-[10px] font-bold">XP</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAchievement(entry.id)}
                        title="Delete achievement"
                        aria-label={`Delete achievement ${entry.title}`}
                        className="no-print shrink-0 rounded p-1 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/10"
                        style={{ color: "var(--accent-crimson)" }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      key={`blank-${slotIndex}`}
                      type="button"
                      onClick={() => achInputRef.current?.focus()}
                      aria-label={`Empty achievement line ${slotIndex + 1}`}
                      className="dcc-grid-border flex h-[34px] w-full items-end border-b pb-1 text-left transition-colors hover:bg-black/5"
                    >
                      <span
                        className="no-print tabular-nums text-[10px] opacity-35"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {slotIndex + 1}.
                      </span>
                    </button>
                  )
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Campaign Notes */}
        <div
          className={`mt-6 border-t pt-4 ${
            campaign.notes.trim() === "" ? "no-print" : ""
          }`}
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <label
            htmlFor="campaign-notes"
            className="mb-1.5 block text-xs font-extrabold tracking-wider uppercase"
            style={{ color: "var(--text-secondary)" }}
          >
            Session &amp; Dungeon Notes
          </label>
          <textarea
            id="campaign-notes"
            rows={3}
            value={campaign.notes}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, notes: e.target.value }))
            }
            placeholder="Track floor bosses, sponsor loot boxes, active quests, or house rules..."
            className="w-full rounded border p-2.5 text-sm outline-none focus:ring-2"
            style={{
              borderColor: "var(--border-subtle)",
              backgroundColor: "var(--bg-input)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        {/* Unofficial Attribution Footer */}
        <footer
          className="mt-5 border-t pt-3 text-center text-[11px]"
          style={{
            borderColor: "var(--border-subtle)",
            color: "var(--text-muted)",
          }}
        >
          Unofficial fan-made campaign tracker for{" "}
          <em>Dungeon Crawler Carl: Unstoppable</em>. Original sheet layout &amp;
          IP © and ™ Matt Dinniman, LLC &amp; Renegade Game Studios.
        </footer>
      </SheetFrame>

      {/* ====================================================================
          Smart Assist Modal: Circle Benefit Purchase / Undo
         ==================================================================== */}
      {circleModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-lg border p-5 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
            }}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <div
                  className="mb-1 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: "var(--accent-cyan)" }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Smart Assist · {playerLabel(circleModal.playerSlot)}
                </div>
                <h3 className="text-base font-extrabold">
                  {circleModal.currentlyFilled
                    ? "Undo Benefit Purchase?"
                    : CIRCLE_META[circleModal.benefitKey].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCircleModal(null)}
                aria-label="Close modal"
                className="rounded p-1 hover:bg-black/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {circleModal.currentlyFilled ? (
              <div className="space-y-4">
                <p
                  className="text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  This will clear the purchase circle for{" "}
                  <strong>{CIRCLE_META[circleModal.benefitKey].title}</strong>.
                  Any Side A deck edits can be adjusted directly on Side A.
                </p>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={deductXp}
                    onChange={(e) => setDeductXp(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>
                    Refund{" "}
                    <strong style={{ color: "var(--accent-amber)" }}>
                      +{CIRCLE_META[circleModal.benefitKey].cost} XP
                    </strong>{" "}
                    to Party XP (currently {campaign.xp} XP)
                  </span>
                </label>

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => confirmCircleModal(true)}
                    className="rounded border px-3 py-2 text-xs font-bold"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    Just Unmark Circle
                  </button>
                  <button
                    type="button"
                    onClick={() => confirmCircleModal(false)}
                    className="rounded px-4 py-2 text-xs font-extrabold text-white"
                    style={{ backgroundColor: "var(--accent-crimson)" }}
                  >
                    Confirm Undo
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {CIRCLE_META[circleModal.benefitKey].hint}
                </p>

                {/* XP status */}
                <div
                  className="flex items-center justify-between rounded border px-3 py-2 text-sm"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-surface-alt)",
                  }}
                >
                  <span className="font-semibold">Cost</span>
                  <span
                    className="tabular-nums font-extrabold"
                    style={{ color: "var(--accent-amber)" }}
                  >
                    {CIRCLE_META[circleModal.benefitKey].cost} XP{" "}
                    <span
                      className="text-xs font-normal"
                      style={{ color: "var(--text-muted)" }}
                    >
                      (Party has {campaign.xp} XP)
                    </span>
                  </span>
                </div>

                {campaign.xp < CIRCLE_META[circleModal.benefitKey].cost && (
                  <p
                    className="flex items-center gap-1.5 text-xs font-medium"
                    style={{ color: "var(--accent-amber)" }}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Party XP is below {CIRCLE_META[circleModal.benefitKey].cost}
                    , but you can still proceed or uncheck auto-deduct.
                  </p>
                )}

                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={deductXp}
                    onChange={(e) => setDeductXp(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>
                    Deduct {CIRCLE_META[circleModal.benefitKey].cost} XP from
                    Party XP
                  </span>
                </label>

                {/* Side A Sync Action */}
                {circleModal.benefitKey === "eliminate_starting" && (
                  <div>
                    <label
                      htmlFor="eliminate-card-select"
                      className="mb-1 block text-xs font-bold uppercase"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Cross out Starting Card on Side A
                    </label>
                    <select
                      id="eliminate-card-select"
                      value={selectedCardId}
                      onChange={(e) => setSelectedCardId(e.target.value)}
                      className="w-full rounded border px-2.5 py-2 text-sm"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-input)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <option value="">
                        Skip — I&apos;ll update Side A manually
                      </option>
                      {campaign.players[circleModal.playerSlot - 1].deck
                        .filter((c) => c.kind === "starting" && !c.eliminated)
                        .map((c, idx) => (
                          <option key={c.id} value={c.id}>
                            #{idx + 1} {cardDisplayLabel(c)}
                            {c.upgrades ? ` (${c.upgrades})` : ""}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {(circleModal.benefitKey === "master_level_1" ||
                  circleModal.benefitKey === "master_level_2") && (
                  <div>
                    <label
                      htmlFor="mastered-card-input"
                      className="mb-1 block text-xs font-bold uppercase"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Card Name to Record on Side A (optional)
                    </label>
                    <input
                      id="mastered-card-input"
                      type="text"
                      value={masteredCardName}
                      onChange={(e) => setMasteredCardName(e.target.value)}
                      placeholder={
                        circleModal.benefitKey === "master_level_1"
                          ? "Enter Level 1 card name..."
                          : "Enter Level 2 card name..."
                      }
                      className="w-full rounded border px-2.5 py-2 text-sm"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-input)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>
                )}

                {circleModal.benefitKey === "starting_hand_check" && (
                  <div>
                    <label
                      htmlFor="checkmark-card-select"
                      className="mb-1 block text-xs font-bold uppercase"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Add Checkmark to Card on Side A
                    </label>
                    <select
                      id="checkmark-card-select"
                      value={selectedCardId}
                      onChange={(e) => setSelectedCardId(e.target.value)}
                      className="w-full rounded border px-2.5 py-2 text-sm"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-input)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <option value="">
                        Skip — I&apos;ll check Side A manually
                      </option>
                      {campaign.players[circleModal.playerSlot - 1].deck
                        .filter((c) => !c.eliminated && !c.checked)
                        .map((c, idx) => (
                          <option key={c.id} value={c.id}>
                            Row {idx + 1}: {cardDisplayLabel(c)}
                            {c.upgrades ? ` (${c.upgrades})` : ""}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => confirmCircleModal(true)}
                    className="rounded border px-3 py-2 text-xs font-bold"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    Just Fill Circle
                  </button>
                  <button
                    type="button"
                    onClick={() => confirmCircleModal(false)}
                    className="rounded px-4 py-2 text-xs font-extrabold text-white"
                    style={{ backgroundColor: "var(--accent-crimson)" }}
                  >
                    Confirm Purchase
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          Modal: Unlimited Permanent Upgrade Purchase (X+1 / X+3)
         ==================================================================== */}
      {upgradeModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-lg border p-5 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
            }}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <div
                  className="mb-1 text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: "var(--accent-amber)" }}
                >
                  {upgradeModal.tier === "basic" ? "X+1 XP Benefit" : "X+3 XP Benefit"} ·{" "}
                  {playerLabel(upgradeModal.playerSlot)}
                </div>
                <h3 className="text-base font-extrabold">
                  Keep Permanent Card Upgrade
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUpgradeModal(null)}
                aria-label="Close upgrade modal"
                className="rounded p-1 hover:bg-black/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              {/* Target Card */}
              <div>
                <label
                  htmlFor="upg-card-select"
                  className="mb-1 block text-xs font-bold uppercase"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Target Card
                </label>
                <select
                  id="upg-card-select"
                  value={upgCardId}
                  onChange={(e) => setUpgCardId(e.target.value)}
                  className="w-full rounded border px-2.5 py-2 text-sm"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                    color: "var(--text-primary)",
                  }}
                >
                  <optgroup label="Recommended Cards">
                    {campaign.players[upgradeModal.playerSlot - 1].deck
                      .filter((c) =>
                        upgradeModal.tier === "basic"
                          ? c.kind === "starting" && !c.eliminated
                          : c.kind !== "starting" && !c.eliminated
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {cardDisplayLabel(c)}
                          {c.upgrades ? ` [${c.upgrades}]` : ""}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Other Deck & Signature Cards">
                    {campaign.players[upgradeModal.playerSlot - 1].deck
                      .filter((c) =>
                        upgradeModal.tier === "basic"
                          ? c.kind !== "starting" && !c.eliminated
                          : c.kind === "starting" && !c.eliminated
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {cardDisplayLabel(c)}
                        </option>
                      ))}
                    <option value="__sig_l1__">
                      Signature Card (level 1):{" "}
                      {campaign.players[upgradeModal.playerSlot - 1]
                        .signature_card_l1 || "(unnamed)"}
                    </option>
                    <option value="__sig_l2__">
                      Signature Card (level 2):{" "}
                      {campaign.players[upgradeModal.playerSlot - 1]
                        .signature_card_l2 || "(unnamed)"}
                    </option>
                    <option value="__custom__">Other / Custom Card Name</option>
                  </optgroup>
                </select>
              </div>

              {upgCardId === "__custom__" && (
                <div>
                  <label
                    htmlFor="upg-custom-card"
                    className="mb-1 block text-xs font-bold uppercase"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Custom Card Name
                  </label>
                  <input
                    id="upg-custom-card"
                    type="text"
                    value={upgCustomCardLabel}
                    onChange={(e) => setUpgCustomCardLabel(e.target.value)}
                    placeholder="Card name"
                    className="w-full rounded border px-2.5 py-2 text-sm"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              )}

              {/* Upgrade Name */}
              <div>
                <label
                  htmlFor="upg-name-input"
                  className="mb-1 block text-xs font-bold uppercase"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Upgrade Name
                </label>
                <input
                  id="upg-name-input"
                  type="text"
                  value={upgName}
                  onChange={(e) => setUpgName(e.target.value)}
                  placeholder="e.g. +2 Attack, Draw 1, Shield 2..."
                  className="w-full rounded border px-2.5 py-2 text-sm"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-input)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              {/* X Cost & Floor */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="upg-cost-x"
                    className="mb-1 flex items-center gap-1 text-xs font-bold uppercase"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <UpgradeCostIcon className="h-3.5 w-3.5" /> Cost (X)
                  </label>
                  <input
                    id="upg-cost-x"
                    type="number"
                    min={0}
                    max={50}
                    value={upgCostX}
                    onChange={(e) =>
                      setUpgCostX(Math.max(0, parseInt(e.target.value, 10) || 0))
                    }
                    className="tabular-nums w-full rounded border px-2.5 py-2 text-sm font-bold"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="upg-floor-select"
                    className="mb-1 block text-xs font-bold uppercase"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Floor Completed
                  </label>
                  <select
                    id="upg-floor-select"
                    value={upgFloor}
                    onChange={(e) => setUpgFloor(parseInt(e.target.value, 10))}
                    className="w-full rounded border px-2.5 py-2 text-sm"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {FLOOR_ORDINALS.map((ord, idx) => (
                      <option key={ord} value={idx + 1}>
                        {ord} Floor
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Computed XP Total */}
              <div
                className="flex items-center justify-between rounded border px-3 py-2 text-sm"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface-alt)",
                }}
              >
                <span className="font-semibold">
                  Calculated XP ({upgCostX} + {upgradeModal.tier === "basic" ? 1 : 3})
                </span>
                <span
                  className="tabular-nums font-extrabold"
                  style={{ color: "var(--accent-amber)" }}
                >
                  {upgCostX + (upgradeModal.tier === "basic" ? 1 : 3)} XP
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <label className="flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={upgDeductXp}
                    onChange={(e) => setUpgDeductXp(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>
                    Deduct {upgCostX + (upgradeModal.tier === "basic" ? 1 : 3)}{" "}
                    XP from Party XP (has {campaign.xp} XP)
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={upgApplyToDeck}
                    onChange={(e) => setUpgApplyToDeck(e.target.checked)}
                    className="h-4 w-4 accent-cyan-500"
                  />
                  <span>Write upgrade next to card on Side A</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUpgradeModal(null)}
                  className="rounded border px-3 py-2 text-xs font-bold"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!upgName.trim()}
                  onClick={confirmUpgradePurchase}
                  className="rounded px-4 py-2 text-xs font-extrabold text-white disabled:opacity-40"
                  style={{ backgroundColor: "var(--accent-crimson)" }}
                >
                  Save Upgrade
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
