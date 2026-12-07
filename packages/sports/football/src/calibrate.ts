// SPDX-License-Identifier: AGPL-3.0-or-later
import { athleteId, createRng, participantId, type MatchInput } from "@stadion-engine/kernel";
import { createDefaultFootballAttributes, type FootballPosition } from "./attributes.js";
import { createFootballLevel1Engine } from "./match-engine.js";
import type { FootballLineupPlayer, FootballMatchSheet } from "./sheet.js";
import { DEFAULT_LEVEL1_PARAMS, type Level1Params } from "./strength.js";

const DEFAULT_FORMATION: FootballPosition[] = [
  "gk",
  "df",
  "df",
  "df",
  "df",
  "mf",
  "mf",
  "mf",
  "fw",
  "fw",
  "fw",
];

export function createBalancedLineup(prefix: string, attributeValue = 10): FootballLineupPlayer[] {
  return DEFAULT_FORMATION.map((position, index) => ({
    athleteId: athleteId(`${prefix}-${index + 1}`),
    position,
    attributes: createDefaultFootballAttributes(attributeValue),
    form: 1,
  }));
}

export interface CalibrationReport {
  matches: number;
  averageGoals: number;
  homeWinRate: number;
  drawRate: number;
  awayWinRate: number;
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
 * Runs a batch of Level-1 matches and reports Milestone 1 calibration metrics.
 */
export function calibrateLevel1(options: CalibrateOptions = {}): CalibrationReport {
  const matches = options.matches ?? 10_000;
  const seed = options.seed ?? 42;
  const params = options.params ?? DEFAULT_LEVEL1_PARAMS;
  const awayAttributeValue = options.awayAttributeValue ?? 10;

  const engine = createFootballLevel1Engine(params);
  const home = participantId("home");
  const away = participantId("away");
  const sheet: FootballMatchSheet = {
    home: createBalancedLineup("home"),
    away: createBalancedLineup("away", awayAttributeValue),
  };
  const input: MatchInput<FootballMatchSheet> = {
    participants: [home, away],
    sheet,
  };

  let goals = 0;
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;

  for (let i = 0; i < matches; i += 1) {
    // Per-match child seed keeps the batch reproducible without one giant stream
    // coupling early Poisson draws to late event noise across iterations.
    const rng = createRng((seed + i * 9973) >>> 0);
    const result = engine.simulate(input, rng);
    const homeGoals = result.scores[home] ?? 0;
    const awayGoals = result.scores[away] ?? 0;
    goals += homeGoals + awayGoals;

    if (result.winner === home) homeWins += 1;
    else if (result.winner === away) awayWins += 1;
    else draws += 1;
  }

  return {
    matches,
    averageGoals: goals / matches,
    homeWinRate: homeWins / matches,
    drawRate: draws / matches,
    awayWinRate: awayWins / matches,
    params,
  };
}

export function formatCalibrationReport(report: CalibrationReport): string {
  const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
  return [
    `matches=${report.matches}`,
    `avgGoals=${report.averageGoals.toFixed(3)}`,
    `homeWin=${pct(report.homeWinRate)}`,
    `draw=${pct(report.drawRate)}`,
    `awayWin=${pct(report.awayWinRate)}`,
    `gBase=${report.params.gBase}`,
    `k=${report.params.k}`,
    `H=${report.params.homeAdvantage}`,
  ].join(" ");
}
