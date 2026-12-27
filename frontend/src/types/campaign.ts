export type CardKind =
  | "starting"
  | "character"
  | "mastered_l1"
  | "mastered_l2"
  | "added";

export type AchievementOwner = "party" | "p1" | "p2";
export type UpgradeTier = "basic" | "advanced";
export type ThemeMode = "system" | "paper";
export type SheetView = "sideA" | "sideB" | "both";

export interface FloorRecord {
  floor: number;
  score: number | null;
  defeats: number;
}

export interface DeckCard {
  id: string;
  default_label: string;
  name: string;
  kind: CardKind;
  checked: boolean;
  eliminated: boolean;
  upgrades: string;
}

export interface PlayerSheet {
  slot: 1 | 2;
  player_name: string;
  crawler: string;
  race: string;
  crawler_class: string;
  starting_health: string;
  starting_mana: string;
  starting_gold: string;
  signature_card_l1: string;
  signature_card_l1_upgrades: string;
  signature_card_l2: string;
  signature_card_l2_upgrades: string;
  deck: DeckCard[];
}

export interface BenefitCircles {
  p1: boolean[];
  p2: boolean[];
}

export interface UpgradePurchase {
  id: string;
  player_slot: 1 | 2;
  tier: UpgradeTier;
  card_id: string | null;
  card_label: string;
  upgrade_name: string;
  upgrade_cost_x: number;
  xp_spent: number;
  floor: number | null;
  created_at: string;
}

export interface BenefitsSheet {
  eliminate_starting: BenefitCircles;
  master_level_1: BenefitCircles;
  master_level_2: BenefitCircles;
  starting_hand_check: BenefitCircles;
  upgrade_purchases: UpgradePurchase[];
}

export interface AchievementEntry {
  id: string;
  title: string;
  xp: number | null;
  floor: number | null;
  player: AchievementOwner;
  notes: string;
  created_at: string;
}

export interface CampaignComputedSummary {
  floors_completed: number;
  current_floor: number;
  total_floor_score: number;
  total_defeats: number;
  defeat_penalty: number;
  achievement_count: number;
  total_achievement_xp: number;
  campaign_score: number;
  total_benefits_purchased: number;
}

export interface AppPreferences {
  last_player1_name: string;
  last_player2_name: string;
}

export interface CampaignSummary {
  id: number;
  party_name: string;
  difficulty: string;
  player_count: 1 | 2;
  xp: number;
  player1_name: string;
  player2_name: string;
  player1_crawler: string;
  player2_crawler: string;
  summary: CampaignComputedSummary;
  created_at: string;
  updated_at: string;
}

export interface CampaignDetail {
  id: number;
  party_name: string;
  difficulty: string;
  player_count: 1 | 2;
  xp: number;
  smart_assist: boolean;
  notes: string;
  floors: FloorRecord[];
  players: PlayerSheet[];
  benefits: BenefitsSheet;
  achievements: AchievementEntry[];
  summary: CampaignComputedSummary;
  created_at: string;
  updated_at: string;
}

export interface CampaignCreatePayload {
  party_name: string;
  difficulty: string;
  player_count: 1 | 2;
  player1_name?: string;
  player2_name?: string;
  player1_crawler: string;
  player2_crawler: string;
  smart_assist: boolean;
  notes?: string;
}

export interface CampaignUpdatePayload {
  party_name: string;
  difficulty: string;
  player_count: 1 | 2;
  xp: number;
  smart_assist: boolean;
  notes: string;
  floors: FloorRecord[];
  players: PlayerSheet[];
  benefits: BenefitsSheet;
  achievements: AchievementEntry[];
}

export interface CampaignExportEnvelope {
  schema_version: number;
  app: string;
  exported_at: string;
  campaign: CampaignUpdatePayload;
}

export const FLOOR_ORDINALS = [
  "1st",
  "2nd",
  "3rd",
  "4th",
  "5th",
  "6th",
  "7th",
  "8th",
  "9th",
] as const;

export const DIFFICULTY_PRESETS = [
  "Normal",
  "Hard",
  "Expert",
  "Unbeatable",
] as const;

export const CRAWLER_GROUPS = [
  {
    label: "Core Game",
    crawlers: ["Carl", "Princess Donut"],
  },
  {
    label: "Crawler Chaos Expansion",
    crawlers: ["Katia", "Imani", "Prepotente", "Archie"],
  },
] as const;

export const CRAWLER_PRESETS = [
  "Carl",
  "Princess Donut",
  "Katia",
  "Imani",
  "Prepotente",
  "Archie",
] as const;

export function createClientId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36).slice(-4);
  return `${prefix}_${stamp}${rand}`;
}

export function cardDisplayLabel(card: DeckCard): string {
  return card.name.trim() || card.default_label || "???";
}

export function computeLocalSummary(
  campaign: Pick<CampaignDetail, "floors" | "benefits" | "achievements">
): CampaignComputedSummary {
  const completedFloors = campaign.floors
    .filter((f) => f.score !== null)
    .map((f) => f.floor);
  const floors_completed = completedFloors.length;
  const current_floor =
    completedFloors.length > 0
      ? Math.min(9, Math.max(...completedFloors) + 1)
      : 1;

  const total_floor_score = campaign.floors.reduce(
    (sum, f) => sum + (f.score ?? 0),
    0
  );
  const total_defeats = campaign.floors.reduce((sum, f) => sum + f.defeats, 0);
  const defeat_penalty = total_defeats * -3;

  const achievement_count = campaign.achievements.length;
  const total_achievement_xp = campaign.achievements.reduce(
    (sum, a) => sum + (a.xp ?? 0),
    0
  );
  const campaign_score =
    total_floor_score + defeat_penalty + total_achievement_xp;

  const b = campaign.benefits;
  const countTrue = (arr: boolean[]) => arr.filter(Boolean).length;
  const circleCount =
    countTrue(b.eliminate_starting.p1) +
    countTrue(b.eliminate_starting.p2) +
    countTrue(b.master_level_1.p1) +
    countTrue(b.master_level_1.p2) +
    countTrue(b.master_level_2.p1) +
    countTrue(b.master_level_2.p2) +
    countTrue(b.starting_hand_check.p1) +
    countTrue(b.starting_hand_check.p2);

  return {
    floors_completed,
    current_floor,
    total_floor_score,
    total_defeats,
    defeat_penalty,
    achievement_count,
    total_achievement_xp,
    campaign_score,
    total_benefits_purchased: circleCount + b.upgrade_purchases.length,
  };
}

export function toUpdatePayload(detail: CampaignDetail): CampaignUpdatePayload {
  return {
    party_name: detail.party_name.trim() || "Untitled Crawl Party",
    difficulty: detail.difficulty,
    player_count: detail.player_count,
    xp: detail.xp,
    smart_assist: detail.smart_assist,
    notes: detail.notes,
    floors: detail.floors,
    players: detail.players,
    benefits: detail.benefits,
    achievements: detail.achievements,
  };
}
