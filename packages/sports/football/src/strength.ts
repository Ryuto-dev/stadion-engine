// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  ATTACK_SECTOR_WEIGHT,
  DEFENSE_SECTOR_WEIGHT,
  type FootballAttributes,
} from "./attributes.js";
import type { FootballLineupPlayer } from "./sheet.js";
import {
  computeTacticalModifiers,
  DEFAULT_FOOTBALL_TACTICS,
  normalizeTactics,
  type FootballTactics,
} from "./tactics.js";

function attackRaw(attributes: FootballAttributes): number {
  return attributes.finishing * 0.45 + attributes.shooting * 0.35 + attributes.passing * 0.2;
}

function defenseRaw(attributes: FootballAttributes): number {
  return attributes.tackling * 0.45 + attributes.positioning * 0.4 + attributes.pace * 0.15;
}

export interface TeamStrength {
  atk: number;
  def: number;
}

/** Weighted attack/defense ratings from the starting eleven. */
export function computeTeamStrength(lineup: readonly FootballLineupPlayer[]): TeamStrength {
  if (lineup.length === 0) {
    return { atk: 0, def: 0 };
  }

  let atkSum = 0;
  let atkWeight = 0;
  let defSum = 0;
  let defWeight = 0;

  for (const player of lineup) {
    const form = player.form ?? 1;
    const attackWeight = ATTACK_SECTOR_WEIGHT[player.position];
    const defenseWeight = DEFENSE_SECTOR_WEIGHT[player.position];

    atkSum += attackRaw(player.attributes) * attackWeight * form;
    atkWeight += attackWeight;
    defSum += defenseRaw(player.attributes) * defenseWeight * form;
    defWeight += defenseWeight;
  }

  return {
    atk: atkWeight === 0 ? 0 : atkSum / atkWeight,
    def: defWeight === 0 ? 0 : defSum / defWeight,
  };
}

export interface ExpectedGoals {
  home: number;
  away: number;
}

export interface Level1Params {
  /** Baseline expected goals per team before strength and home adjustments. */
  gBase: number;
  /** Sensitivity of expected goals to (atk - def) differences. */
  k: number;
  /** Home advantage multiplier H. */
  homeAdvantage: number;
}

/** Default parameters tuned toward Milestone 1 equal-team bands. */
export const DEFAULT_LEVEL1_PARAMS: Level1Params = {
  gBase: 1.3,
  k: 0.18,
  homeAdvantage: 1.12,
};

/** Applies Level-2 tactical modifiers onto base team strength. */
export function applyTacticsToStrength(
  strength: TeamStrength,
  tactics: FootballTactics = DEFAULT_FOOTBALL_TACTICS,
): TeamStrength {
  const modifiers = computeTacticalModifiers(normalizeTactics(tactics));
  return {
    atk: strength.atk * modifiers.attackFactor,
    def: strength.def * modifiers.defenseFactor,
  };
}

/**
 * λ_home = G_base * exp(k * (atk_home - def_away)) * H
 * λ_away = G_base * exp(k * (atk_away - def_home)) / H
 */
export function computeExpectedGoals(
  home: TeamStrength,
  away: TeamStrength,
  params: Level1Params = DEFAULT_LEVEL1_PARAMS,
): ExpectedGoals {
  const { gBase, k, homeAdvantage } = params;
  return {
    home: gBase * Math.exp(k * (home.atk - away.def)) * homeAdvantage,
    away: (gBase * Math.exp(k * (away.atk - home.def))) / homeAdvantage,
  };
}
