// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { athleteId, competitionId, fixtureId, participantId } from "./ids.js";
import type { Athlete, Competition, Fixture, MatchOutcome, Participant } from "./types.js";

function roundTrip<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

describe("agnostic kernel types", () => {
  it("builds a JSON-serializable athlete and participant graph", () => {
    const clubId = participantId("club-alpha");
    const playerId = athleteId("ath-001");

    const athlete: Athlete<{ pace: number; vision: number }> = {
      id: playerId,
      name: "Alex Example",
      birthDate: "2001-06-15",
      positions: ["midfielder"],
      attributes: { pace: 12, vision: 14 },
      currentAbility: 120,
      potentialAbility: 150,
      contract: {
        participantId: clubId,
        wage: 5_000,
        expiresOn: "2028-06-30",
      },
      form: 1,
      fatigue: 0,
      injuryDaysRemaining: 0,
    };

    const participant: Participant = {
      id: clubId,
      name: "Alpha FC",
      reputation: 5_000,
      squad: [playerId],
      defaultStrategyId: "balanced",
      finances: {
        balance: 1_000_000,
        transferBudget: 200_000,
        wageBudget: 50_000,
      },
    };

    const restoredAthlete = roundTrip(athlete);
    const restoredParticipant = roundTrip(participant);

    expect(restoredAthlete.id).toBe("ath-001");
    expect(restoredAthlete.attributes.vision).toBe(14);
    expect(restoredParticipant.squad).toEqual(["ath-001"]);
    expect(restoredParticipant.finances.balance).toBe(1_000_000);
  });

  it("models competition fixtures with agnostic match outcomes", () => {
    const home = participantId("home");
    const away = participantId("away");
    const competition: Competition = {
      id: competitionId("league-1"),
      name: "Example League",
      format: { kind: "roundRobin", legs: 2 },
      participantIds: [home, away],
      tieBreakers: ["points", "scoreDifference", "scoreFor", "headToHead"],
    };

    const outcome: MatchOutcome = {
      scores: { [home]: 2, [away]: 1 },
      winner: home,
    };

    const fixture: Fixture = {
      id: fixtureId("fx-1"),
      competitionId: competition.id,
      round: 1,
      participantIds: [home, away],
      result: outcome,
      scheduledOn: "2026-08-01",
    };

    const restored = roundTrip({ competition, fixture });
    expect(restored.competition.format.kind).toBe("roundRobin");
    expect(restored.fixture.result?.winner).toBe("home");
    expect(restored.fixture.result?.scores.home).toBe(2);
  });

  it("supports draw outcomes without a participant winner", () => {
    const a = participantId("a");
    const b = participantId("b");
    const outcome: MatchOutcome = {
      scores: { [a]: 1, [b]: 1 },
      winner: "draw",
    };

    expect(roundTrip(outcome).winner).toBe("draw");
  });
});
