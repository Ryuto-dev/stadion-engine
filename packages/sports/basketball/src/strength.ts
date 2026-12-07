// SPDX-License-Identifier: AGPL-3.0-or-later
import type { BasketballLineupPlayer } from "./sheet.js";

export interface Level1Params {
  /** Baseline expected points for a balanced matchup. */
  baselinePoints: number;
  /** Multiplicative home-court boost for the home side. */
  homeCourtFactor: number;
  /** Soft floor for expected points. */
  minExpectedPoints: number;
  /** Soft ceiling for expected points. */
  maxExpectedPoints: number;
}

export const DEFAULT_LEVEL1_PARAMS: Level1Params = {
  baselinePoints: 108,
  homeCourtFactor: 1.03,
  minExpectedPoints: 78,
  maxExpectedPoints: 138,
};

export interface TeamStrength {
  offense: number;
  defense: number;
}

export interface ExpectedPoints {
  home: number;
  away: number;
}

function meanAttr(
  players: readonly BasketballLineupPlayer[],
  pick: (player: BasketballLineupPlayer) => number,
): number {
  if (players.length === 0) return 10;
  const sum = players.reduce((acc, player) => acc + pick(player), 0);
  return sum / players.length;
}

function formFactor(player: BasketballLineupPlayer): number {
  const fatiguePenalty = Math.min(0.2, player.fatigue / 100);
  return Math.max(0.7, player.form - fatiguePenalty);
}

/** Derives team offense/defense ratings from the five starters. */
export function computeTeamStrength(players: readonly BasketballLineupPlayer[]): TeamStrength {
  const offense =
    meanAttr(
      players,
      (p) =>
        (p.attributes.shooting * 1.2 +
          p.attributes.finishing * 1.1 +
          p.attributes.playmaking +
          p.attributes.athleticism * 0.8) *
        formFactor(p),
    ) / 4.1;
  const defense =
    meanAttr(
      players,
      (p) =>
        (p.attributes.defense * 1.3 +
          p.attributes.rebounding * 1.1 +
          p.attributes.athleticism * 0.9 +
          p.attributes.stamina * 0.7) *
        formFactor(p),
    ) / 4;
  return { offense, defense };
}

export function computeExpectedPoints(
  home: TeamStrength,
  away: TeamStrength,
  params: Level1Params = DEFAULT_LEVEL1_PARAMS,
): ExpectedPoints {
  const balance = 10;
  const homeRaw =
    params.baselinePoints *
    params.homeCourtFactor *
    (home.offense / Math.max(1, away.defense)) *
    (balance / 10);
  const awayRaw =
    params.baselinePoints * (away.offense / Math.max(1, home.defense)) * (balance / 10);

  return {
    home: clamp(homeRaw, params.minExpectedPoints, params.maxExpectedPoints),
    away: clamp(awayRaw, params.minExpectedPoints, params.maxExpectedPoints),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
