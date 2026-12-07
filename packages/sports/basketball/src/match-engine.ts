// SPDX-License-Identifier: AGPL-3.0-or-later
import type {
  MatchEngine,
  MatchInput,
  MatchOutcome,
  ParticipantId,
  Rng,
} from "@stadion-engine/kernel";
import { samplePoisson } from "@stadion-engine/kernel";
import type { BasketballMatchSheet } from "./sheet.js";
import {
  computeExpectedPoints,
  computeTeamStrength,
  DEFAULT_LEVEL1_PARAMS,
  type ExpectedPoints,
  type Level1Params,
} from "./strength.js";

export interface BasketballMatchResult extends MatchOutcome {
  expectedPoints: ExpectedPoints;
  overtimePeriods: number;
}

function requireTwoParticipants(
  participants: readonly ParticipantId[],
): [ParticipantId, ParticipantId] {
  const home = participants[0];
  const away = participants[1];
  if (!home || !away || participants.length !== 2) {
    throw new Error("basketball level-1 engine requires exactly two participants");
  }
  return [home, away];
}

/** Samples a high basketball score by summing smaller Poisson draws. */
function sampleScore(expected: number, rng: Rng): number {
  const a = samplePoisson(expected * 0.4, rng);
  const b = samplePoisson(expected * 0.35, rng);
  const c = samplePoisson(expected * 0.25, rng);
  return a + b + c;
}

function sampleOvertimePoints(rng: Rng): number {
  return 8 + samplePoisson(4, rng);
}

export function createBasketballLevel1Engine(
  params: Level1Params = DEFAULT_LEVEL1_PARAMS,
): MatchEngine<BasketballMatchSheet, BasketballMatchResult> {
  return {
    id: "basketball-level-1",
    version: "0.1.0",
    simulate(input: MatchInput<BasketballMatchSheet>, rng: Rng): BasketballMatchResult {
      const [homeId, awayId] = requireTwoParticipants(input.participants);
      const homeStrength = computeTeamStrength(input.sheet.home);
      const awayStrength = computeTeamStrength(input.sheet.away);
      const expectedPoints = computeExpectedPoints(homeStrength, awayStrength, params);

      let homeScore = sampleScore(expectedPoints.home, rng);
      let awayScore = sampleScore(expectedPoints.away, rng);
      let overtimePeriods = 0;

      // Basketball regulation can tie; resolve with OT until there is a winner.
      while (homeScore === awayScore) {
        overtimePeriods += 1;
        homeScore += sampleOvertimePoints(rng);
        awayScore += sampleOvertimePoints(rng);
      }

      const winner: ParticipantId = homeScore > awayScore ? homeId : awayId;

      return {
        scores: {
          [homeId]: homeScore,
          [awayId]: awayScore,
        },
        winner,
        expectedPoints,
        overtimePeriods,
      };
    },
  };
}
