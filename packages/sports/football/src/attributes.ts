// SPDX-License-Identifier: AGPL-3.0-or-later

/** Football pitch sectors used for line-up weighting. */
export const FOOTBALL_POSITIONS = ["gk", "df", "mf", "fw"] as const;
export type FootballPosition = (typeof FOOTBALL_POSITIONS)[number];

/**
 * Level-1 football attributes on a 1–20 scale (10 ≈ average).
 * Kept intentionally small; richer models can expand later.
 */
export interface FootballAttributes {
  finishing: number;
  shooting: number;
  passing: number;
  tackling: number;
  positioning: number;
  pace: number;
  stamina: number;
}

export const FOOTBALL_ATTRIBUTE_KEYS = [
  "finishing",
  "shooting",
  "passing",
  "tackling",
  "positioning",
  "pace",
  "stamina",
] as const satisfies readonly (keyof FootballAttributes)[];

export function createDefaultFootballAttributes(value = 10): FootballAttributes {
  return {
    finishing: value,
    shooting: value,
    passing: value,
    tackling: value,
    positioning: value,
    pace: value,
    stamina: value,
  };
}

/** Relative contribution of each sector to team attack. */
export const ATTACK_SECTOR_WEIGHT: Record<FootballPosition, number> = {
  gk: 0.15,
  df: 0.45,
  mf: 0.95,
  fw: 1.25,
};

/** Relative contribution of each sector to team defense. */
export const DEFENSE_SECTOR_WEIGHT: Record<FootballPosition, number> = {
  gk: 1.2,
  df: 1.25,
  mf: 0.75,
  fw: 0.35,
};
