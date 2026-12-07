// SPDX-License-Identifier: AGPL-3.0-or-later
import type { SeasonView } from "../worker/messages";

/** Top-level app flow. */
export type AppScreenId = "lobby" | "game";

/**
 * Stable in-game navigation ids (manager-ready).
 * Future manager screens can extend this union without renaming.
 */
export type GameScreenId = "home" | "league" | "club" | "match" | "market" | "inbox";

export type LeagueSubId = "table" | "fixtures" | "results";
export type ClubSubId = "squad" | "tactics" | "finances";

/** Nav ids only — labels come from i18n (`desktop.nav.*`). */
export const GAME_NAV_IDS: readonly GameScreenId[] = [
  "home",
  "league",
  "club",
  "match",
  "market",
  "inbox",
] as const;

export function formatMoney(value: number, locale = "en"): string {
  const tag = locale === "pt" ? "pt-BR" : "en-US";
  return value.toLocaleString(tag);
}

/** Interpolation values for `desktop.seasonMeta`. */
export function seasonMetaParams(season: SeasonView): {
  year: number;
  played: number;
  total: number;
  phase: string;
  pack: string;
} {
  const played = season.phase === "ended" ? season.totalRounds : season.lastPlayedRound;
  return {
    year: season.seasonYear,
    played,
    total: season.totalRounds,
    phase: season.phase,
    pack: season.packName ? ` · ${season.packName}` : "",
  };
}

/** English fallback for save labels when no translator is available. */
export function seasonMetaLabel(season: SeasonView): string {
  const p = seasonMetaParams(season);
  return `Season ${p.year} · Round ${p.played} / ${p.total} · ${p.phase}${p.pack}`;
}

/**
 * Club context for observer UI.
 * `managedClubId` is reserved for a future human-manager mode (unused for now).
 */
export interface ClubFocus {
  focusedClubId: string | null;
  /** @reserved manager mode */
  managedClubId?: string | null;
}
