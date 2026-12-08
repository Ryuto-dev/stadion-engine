// SPDX-License-Identifier: AGPL-3.0-or-later
import { athleteId, createRng, participantId, type MatchInput } from "@stadion-engine/kernel";
import { createDefaultFootballAttributes, type FootballPosition } from "./attributes.js";
import { createFootballLevel1Engine, createFootballLevel2Engine } from "./match-engine.js";
import type { FootballLineupPlayer, FootballMatchSheet } from "./sheet.js";
import { DEFAULT_LEVEL1_PARAMS, type Level1Params } from "./strength.js";
import {
  DEFAULT_FOOTBALL_TACTICS,
  FOOTBALL_STRATEGY_PRESETS,
  type FootballTactics,
} from "./tactics.js";

const DEFAULT_SHAPE: FootballPosition[] = [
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
  return DEFAULT_SHAPE.map((position, index) => ({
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

export interface Level2EventAverages {
  shots: number;
  chances: number;
  yellowCards: number;
  redCards: number;
  homeShots: number;
  awayShots: number;
  homeChances: number;
  awayChances: number;
  homeYellowCards: number;
  awayYellowCards: number;
}

export interface Level2CalibrationReport extends CalibrationReport {
  engineId: "football-level-2";
  homeTacticsLabel: string;
  awayTacticsLabel: string;
  events: Level2EventAverages;
}

/** Level-2 batch with optional tactics on each side (defaults: balanced vs balanced). */
export function calibrateLevel2(
  options: CalibrateOptions & {
    homeTactics?: FootballTactics;
    awayTactics?: FootballTactics;
    homeTacticsLabel?: string;
    awayTacticsLabel?: string;
    homeLineup?: FootballLineupPlayer[];
    awayLineup?: FootballLineupPlayer[];
  } = {},
): Level2CalibrationReport {
  const matches = options.matches ?? 10_000;
  const seed = options.seed ?? 42;
  const params = options.params ?? DEFAULT_LEVEL1_PARAMS;
  const engine = createFootballLevel2Engine(params);
  const home = participantId("home");
  const away = participantId("away");
  const sheet: FootballMatchSheet = {
    home: options.homeLineup ?? createBalancedLineup("home"),
    away: options.awayLineup ?? createBalancedLineup("away", options.awayAttributeValue ?? 10),
    homeTactics: options.homeTactics ?? DEFAULT_FOOTBALL_TACTICS,
    awayTactics: options.awayTactics ?? DEFAULT_FOOTBALL_TACTICS,
  };
  const input: MatchInput<FootballMatchSheet> = {
    participants: [home, away],
    sheet,
  };

  let goals = 0;
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let shots = 0;
  let chances = 0;
  let yellowCards = 0;
  let redCards = 0;
  let homeShots = 0;
  let awayShots = 0;
  let homeChances = 0;
  let awayChances = 0;
  let homeYellowCards = 0;
  let awayYellowCards = 0;

  for (let i = 0; i < matches; i += 1) {
    const rng = createRng((seed + i * 9973) >>> 0);
    const result = engine.simulate(input, rng);
    goals += (result.scores[home] ?? 0) + (result.scores[away] ?? 0);
    if (result.winner === home) homeWins += 1;
    else if (result.winner === away) awayWins += 1;
    else draws += 1;

    for (const event of result.events) {
      const isHome = event.participantId === home;
      if (event.kind === "shot") {
        shots += 1;
        if (isHome) homeShots += 1;
        else awayShots += 1;
      } else if (event.kind === "chance") {
        chances += 1;
        if (isHome) homeChances += 1;
        else awayChances += 1;
      } else if (event.kind === "yellowCard") {
        yellowCards += 1;
        if (isHome) homeYellowCards += 1;
        else awayYellowCards += 1;
      } else if (event.kind === "redCard") {
        redCards += 1;
      }
    }
  }

  return {
    matches,
    averageGoals: goals / matches,
    homeWinRate: homeWins / matches,
    drawRate: draws / matches,
    awayWinRate: awayWins / matches,
    params,
    engineId: "football-level-2",
    homeTacticsLabel: options.homeTacticsLabel ?? "balanced",
    awayTacticsLabel: options.awayTacticsLabel ?? "balanced",
    events: {
      shots: shots / matches,
      chances: chances / matches,
      yellowCards: yellowCards / matches,
      redCards: redCards / matches,
      homeShots: homeShots / matches,
      awayShots: awayShots / matches,
      homeChances: homeChances / matches,
      awayChances: awayChances / matches,
      homeYellowCards: homeYellowCards / matches,
      awayYellowCards: awayYellowCards / matches,
    },
  };
}

export function formatLevel2CalibrationReport(report: Level2CalibrationReport): string {
  return [
    formatCalibrationReport(report),
    `engine=${report.engineId}`,
    `tactics=${report.homeTacticsLabel}-vs-${report.awayTacticsLabel}`,
    `shots=${report.events.shots.toFixed(2)}`,
    `chances=${report.events.chances.toFixed(2)}`,
    `yellows=${report.events.yellowCards.toFixed(2)}`,
    `reds=${report.events.redCards.toFixed(3)}`,
    `homeShots=${report.events.homeShots.toFixed(2)}`,
  ].join(" ");
}

/** Convenience: attacking vs defensive Level-2 contrast batch. */
export function calibrateLevel2AttackingVsDefensive(
  options: CalibrateOptions = {},
): Level2CalibrationReport {
  return calibrateLevel2({
    ...options,
    homeTactics: FOOTBALL_STRATEGY_PRESETS.attacking,
    awayTactics: FOOTBALL_STRATEGY_PRESETS.defensive,
    homeTacticsLabel: "attacking",
    awayTacticsLabel: "defensive",
  });
}
