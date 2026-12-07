// SPDX-License-Identifier: AGPL-3.0-or-later
import type {
  MatchEngine,
  MatchInput,
  MatchOutcome,
  ParticipantId,
  Rng,
} from "@stadion-engine/kernel";
import type { FootballMatchEvent } from "./events.js";
import { buildMatchEvents } from "./events.js";
import { samplePoisson } from "./poisson.js";
import type { FootballMatchSheet } from "./sheet.js";
import {
  computeExpectedGoals,
  computeTeamStrength,
  DEFAULT_LEVEL1_PARAMS,
  type ExpectedGoals,
  type Level1Params,
} from "./strength.js";

export interface FootballMatchResult extends MatchOutcome {
  expectedGoals: ExpectedGoals;
  events: FootballMatchEvent[];
}

function requireTwoParticipants(
  participants: readonly ParticipantId[],
): [ParticipantId, ParticipantId] {
  const home = participants[0];
  const away = participants[1];
  if (!home || !away || participants.length !== 2) {
    throw new Error("football level-1 engine requires exactly two participants");
  }
  return [home, away];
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

export function createFootballLevel1Engine(
  params: Level1Params = DEFAULT_LEVEL1_PARAMS,
): MatchEngine<FootballMatchSheet, FootballMatchResult> {
  return {
    id: "football-level-1",
    version: "0.1.0",
    simulate(input: MatchInput<FootballMatchSheet>, rng: Rng): FootballMatchResult {
      const [homeId, awayId] = requireTwoParticipants(input.participants);
      const homeStrength = computeTeamStrength(input.sheet.home);
      const awayStrength = computeTeamStrength(input.sheet.away);
      const expectedGoals = computeExpectedGoals(homeStrength, awayStrength, params);

      const homeGoals = samplePoisson(expectedGoals.home, rng);
      const awayGoals = samplePoisson(expectedGoals.away, rng);
      const events = buildMatchEvents(
        {
          homeId,
          awayId,
          homeGoals,
          awayGoals,
        },
        rng,
      );

      return {
        scores: {
          [homeId]: homeGoals,
          [awayId]: awayGoals,
        },
        winner: resolveWinner(homeId, awayId, homeGoals, awayGoals),
        expectedGoals,
        events,
      };
    },
  };
}
