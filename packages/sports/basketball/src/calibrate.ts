// SPDX-License-Identifier: AGPL-3.0-or-later
import { athleteId, createRng, participantId, type MatchInput } from "@stadion-engine/kernel";
import {
  BASKETBALL_POSITIONS,
  createDefaultBasketballAttributes,
  type BasketballPosition,
} from "./attributes.js";
import { createBasketballLevel1Engine } from "./match-engine.js";
import type { BasketballLineupPlayer, BasketballMatchSheet } from "./sheet.js";
import { DEFAULT_LEVEL1_PARAMS, type Level1Params } from "./strength.js";

export function createBalancedLineup(
  prefix: string,
  attributeValue = 10,
  ability = 100,
): BasketballLineupPlayer[] {
  return BASKETBALL_POSITIONS.map((position: BasketballPosition, index) => ({
    athleteId: athleteId(`${prefix}-${index + 1}`),
    position,
    attributes: createDefaultBasketballAttributes(attributeValue),
    currentAbility: ability,
    form: 1,
    fatigue: 0,
  }));
}

export interface CalibrationReport {
  matches: number;
  averageTotalPoints: number;
  averageHomePoints: number;
  averageAwayPoints: number;
  homeWinRate: number;
  awayWinRate: number;
  overtimeRate: number;
  averageMargin: number;
  params: Level1Params;
}

export interface CalibrateOptions {
  matches?: number;
  seed?: number;
  params?: Level1Params;
  /** Away team attribute level; home stays at 10. Defaults to equal teams. */
  awayAttributeValue?: number;
}

/**
 * Runs a batch of Level-1 basketball matches and reports calibration metrics.
 * Soft targets (equal teams): ~210–230 total points, home win ~55–62%, OT ~3–8%.
 */
export function calibrateLevel1(options: CalibrateOptions = {}): CalibrationReport {
  const matches = options.matches ?? 10_000;
  const seed = options.seed ?? 42;
  const params = options.params ?? DEFAULT_LEVEL1_PARAMS;
  const awayAttributeValue = options.awayAttributeValue ?? 10;

  const engine = createBasketballLevel1Engine(params);
  const home = participantId("home");
  const away = participantId("away");
  const sheet: BasketballMatchSheet = {
    home: createBalancedLineup("home"),
    away: createBalancedLineup("away", awayAttributeValue),
  };
  const input: MatchInput<BasketballMatchSheet> = {
    participants: [home, away],
    sheet,
  };

  let totalPoints = 0;
  let homePoints = 0;
  let awayPoints = 0;
  let homeWins = 0;
  let awayWins = 0;
  let overtimeGames = 0;
  let marginSum = 0;

  for (let i = 0; i < matches; i += 1) {
    const rng = createRng((seed + i * 9973) >>> 0);
    const result = engine.simulate(input, rng);
    const homeScore = result.scores[home] ?? 0;
    const awayScore = result.scores[away] ?? 0;
    homePoints += homeScore;
    awayPoints += awayScore;
    totalPoints += homeScore + awayScore;
    marginSum += Math.abs(homeScore - awayScore);
    if (result.overtimePeriods > 0) overtimeGames += 1;
    if (result.winner === home) homeWins += 1;
    else awayWins += 1;
  }

  return {
    matches,
    averageTotalPoints: totalPoints / matches,
    averageHomePoints: homePoints / matches,
    averageAwayPoints: awayPoints / matches,
    homeWinRate: homeWins / matches,
    awayWinRate: awayWins / matches,
    overtimeRate: overtimeGames / matches,
    averageMargin: marginSum / matches,
    params,
  };
}

export function formatCalibrationReport(report: CalibrationReport): string {
  const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
  return [
    `matches=${report.matches}`,
    `avgTotal=${report.averageTotalPoints.toFixed(1)}`,
    `avgHome=${report.averageHomePoints.toFixed(1)}`,
    `avgAway=${report.averageAwayPoints.toFixed(1)}`,
    `homeWin=${pct(report.homeWinRate)}`,
    `awayWin=${pct(report.awayWinRate)}`,
    `ot=${pct(report.overtimeRate)}`,
    `avgMargin=${report.averageMargin.toFixed(1)}`,
    `baseline=${report.params.baselinePoints}`,
    `H=${report.params.homeCourtFactor}`,
  ].join(" ");
}
