// SPDX-License-Identifier: AGPL-3.0-or-later

/** Default when an athlete was created before hidden attrs existed. */
export const DEFAULT_HIDDEN_TRAIT = 50;

export function clampHiddenTrait(value: number | undefined): number {
  if (value === undefined || Number.isNaN(value)) return DEFAULT_HIDDEN_TRAIT;
  return Math.max(0, Math.min(100, value));
}

/**
 * How “big” a fixture feels (0 = routine, 1 = title/rivalry heat).
 * Uses reputation clash and current table places when available.
 */
export function computeMatchOccasion(options: {
  homeReputation: number;
  awayReputation: number;
  /** 1-based league place; omit before any matches. */
  homeRank?: number;
  awayRank?: number;
  teamCount: number;
}): number {
  const { homeReputation, awayReputation, teamCount } = options;
  const repGap = Math.abs(homeReputation - awayReputation);
  const repClash = 1 - Math.min(1, repGap / 5_000);
  const bothStrong = Math.min(homeReputation, awayReputation) / 9_000;

  let tableClash = 0.35;
  if (
    options.homeRank !== undefined &&
    options.awayRank !== undefined &&
    teamCount > 1 &&
    options.homeRank > 0 &&
    options.awayRank > 0
  ) {
    const placeSum = options.homeRank + options.awayRank;
    // Top-of-table meetings score high; bottom-table low.
    tableClash = 1 - Math.min(1, (placeSum - 2) / Math.max(2, teamCount));
  }

  const raw = 0.35 * repClash + 0.35 * bothStrong + 0.3 * tableClash;
  return Math.max(0, Math.min(1, raw));
}

/**
 * Multiplier applied to player readiness from consistency + big-game traits.
 * Ordinary matches (~occasion 0): mostly consistency (±~4%).
 * Huge occasions (~1): bigGame can swing about ±12% on top of that.
 */
export function hiddenReadinessFactor(
  consistency: number | undefined,
  bigGame: number | undefined,
  occasion: number,
): number {
  const c = clampHiddenTrait(consistency);
  const g = clampHiddenTrait(bigGame);
  const occ = Math.max(0, Math.min(1, occasion));
  const consistencyMod = 1 + ((c - 50) / 50) * 0.04;
  const bigGameMod = 1 + ((g - 50) / 50) * 0.12 * occ;
  return Math.max(0.85, Math.min(1.2, consistencyMod * bigGameMod));
}

/** Form drift scale for daily recovery: high consistency → smaller swings. */
export function consistencyFormDriftScale(consistency: number | undefined): number {
  const c = clampHiddenTrait(consistency);
  // 100 → 0.4× drift, 50 → 1×, 0 → 1.6×
  return Math.max(0.4, Math.min(1.6, 1.6 - (c / 100) * 1.2));
}
