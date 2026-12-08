// SPDX-License-Identifier: AGPL-3.0-or-later
import type {
  MatchEngine,
  MatchInput,
  MatchOutcome,
  ParticipantId,
  Rng,
} from "@stadion-engine/kernel";
import type { FootballMatchEvent } from "./events.js";
import {
  placeLineupOnPitch,
  PITCH_LENGTH,
  PITCH_WIDTH,
  shapePlayersForBall,
  type PitchPlayer,
} from "./pitch.js";
import type { FootballMatchSheet } from "./sheet.js";
import {
  applyTacticsToStrength,
  computeTeamStrength,
  DEFAULT_LEVEL1_PARAMS,
  type Level1Params,
} from "./strength.js";
import { DEFAULT_FOOTBALL_TACTICS, normalizeTactics, type FootballTactics } from "./tactics.js";

export interface PitchFrame {
  minute: number;
  ballX: number;
  ballY: number;
  possession: "home" | "away";
  homeScore: number;
  awayScore: number;
  players: PitchPlayer[];
}

export interface FootballTickMatchResult extends MatchOutcome {
  frames: PitchFrame[];
  kickoffPlayers: PitchPlayer[];
  events: FootballMatchEvent[];
  homeTactics: FootballTactics;
  awayTactics: FootballTactics;
  engineId: "football-level-3";
}

function requireTwoParticipants(
  participants: readonly ParticipantId[],
): [ParticipantId, ParticipantId] {
  const home = participants[0];
  const away = participants[1];
  if (!home || !away || participants.length !== 2) {
    throw new Error("football level-3 engine requires exactly two participants");
  }
  return [home, away];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function resolveWinner(
  homeId: ParticipantId,
  awayId: ParticipantId,
  homeGoals: number,
  awayGoals: number,
): ParticipantId | "draw" {
  if (homeGoals > awayGoals) return homeId;
  if (awayGoals > homeGoals) return awayId;
  return "draw";
}

/**
 * Level 3: minute ticks with ball position on a 2D pitch.
 * Still a coarse model — possession drifts, chances fire in the final third.
 */
export function createFootballLevel3Engine(
  params: Level1Params = DEFAULT_LEVEL1_PARAMS,
): MatchEngine<FootballMatchSheet, FootballTickMatchResult> {
  return {
    id: "football-level-3",
    version: "0.2.0",
    simulate(input: MatchInput<FootballMatchSheet>, rng: Rng): FootballTickMatchResult {
      const [homeId, awayId] = requireTwoParticipants(input.participants);
      const homeTactics = normalizeTactics(input.sheet.homeTactics ?? DEFAULT_FOOTBALL_TACTICS);
      const awayTactics = normalizeTactics(input.sheet.awayTactics ?? DEFAULT_FOOTBALL_TACTICS);

      const occasion = input.sheet.occasion ?? 0;
      const homeStrength = applyTacticsToStrength(
        computeTeamStrength(input.sheet.home, { occasion }),
        homeTactics,
      );
      const awayStrength = applyTacticsToStrength(
        computeTeamStrength(input.sheet.away, { occasion }),
        awayTactics,
      );

      const homeChanceRate =
        params.gBase *
        Math.exp(params.k * (homeStrength.atk - awayStrength.def)) *
        params.homeAdvantage *
        (1 / 90);
      const awayChanceRate =
        (params.gBase *
          Math.exp(params.k * (awayStrength.atk - homeStrength.def)) *
          (1 / params.homeAdvantage)) /
        90;

      const kickoffPlayers = [
        ...placeLineupOnPitch(input.sheet.home, "home"),
        ...placeLineupOnPitch(input.sheet.away, "away"),
      ];

      let possession: "home" | "away" = rng.next() < 0.55 ? "home" : "away";
      let ballX = PITCH_LENGTH / 2;
      let ballY = PITCH_WIDTH / 2;
      let homeScore = 0;
      let awayScore = 0;
      const frames: PitchFrame[] = [];
      const events: FootballMatchEvent[] = [];

      for (let minute = 1; minute <= 90; minute += 1) {
        const pressBonus =
          possession === "home"
            ? (awayTactics.pressing - 50) / 400
            : (homeTactics.pressing - 50) / 400;
        if (rng.next() < 0.18 + pressBonus) {
          possession = possession === "home" ? "away" : "home";
        }

        const attackDir = possession === "home" ? 1 : -1;
        const tempo = 3.5 + rng.next() * 7 + homeTactics.width / 80;
        ballX = clamp(ballX + attackDir * tempo, 4, PITCH_LENGTH - 4);
        ballY = clamp(
          ballY + (rng.next() - 0.5) * (8 + awayTactics.width / 40),
          4,
          PITCH_WIDTH - 4,
        );

        const inFinalThird =
          possession === "home" ? ballX > PITCH_LENGTH * 0.66 : ballX < PITCH_LENGTH * 0.34;
        const chanceRate = possession === "home" ? homeChanceRate : awayChanceRate;

        if (inFinalThird && rng.next() < chanceRate * 1.8) {
          const isGoal = rng.next() < 0.28;
          const participantId = possession === "home" ? homeId : awayId;
          events.push({
            minute,
            kind: isGoal ? "goal" : "shot",
            participantId,
          });
          if (isGoal) {
            if (possession === "home") homeScore += 1;
            else awayScore += 1;
            ballX = PITCH_LENGTH / 2;
            ballY = PITCH_WIDTH / 2;
            possession = possession === "home" ? "away" : "home";
          }
        }

        frames.push({
          minute,
          ballX,
          ballY,
          possession,
          homeScore,
          awayScore,
          players: shapePlayersForBall(kickoffPlayers, ballX, ballY, possession),
        });
      }

      events.sort((a, b) => a.minute - b.minute || a.kind.localeCompare(b.kind));

      return {
        scores: {
          [homeId]: homeScore,
          [awayId]: awayScore,
        },
        winner: resolveWinner(homeId, awayId, homeScore, awayScore),
        frames,
        kickoffPlayers,
        events,
        homeTactics,
        awayTactics,
        engineId: "football-level-3",
      };
    },
  };
}
