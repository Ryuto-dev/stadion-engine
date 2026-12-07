// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { createRng } from "./rng.js";
import { participantId } from "./ids.js";
import type { MatchOutcome } from "./types.js";
import type { MatchEngine, MatchInput, SportPack } from "./sport-pack.js";

interface StubSheet {
  homeStrength: number;
  awayStrength: number;
}

interface StubAttributes {
  skill: number;
}

function createStubEngine(): MatchEngine<StubSheet, MatchOutcome> {
  return {
    id: "stub-level-1",
    version: "0.0.0-dev",
    simulate(input: MatchInput<StubSheet>, rng) {
      const [home, away] = input.participants;
      if (!home || !away) {
        throw new Error("stub engine requires exactly two participants");
      }

      const homeRoll = rng.next() * input.sheet.homeStrength;
      const awayRoll = rng.next() * input.sheet.awayStrength;
      const homeScore = Math.floor(homeRoll);
      const awayScore = Math.floor(awayRoll);

      let winner: MatchOutcome["winner"] = "draw";
      if (homeScore > awayScore) winner = home;
      else if (awayScore > homeScore) winner = away;

      return {
        scores: { [home]: homeScore, [away]: awayScore },
        winner,
      };
    },
  };
}

function createStubPack(): SportPack<StubSheet, MatchOutcome, StubAttributes> {
  return {
    id: "stub",
    version: "0.0.0-dev",
    matchEngine: createStubEngine(),
    competitionRules: {
      points: { win: 3, draw: 1, loss: 0 },
      tieBreakers: ["points", "scoreDifference", "scoreFor"],
    },
    athleteModel: {
      positions: ["player"],
      attributeKeys: ["skill"],
      createDefaultAttributes: () => ({ skill: 10 }),
    },
    generators: { id: "stub-generators" },
  };
}

describe("SportPack and MatchEngine", () => {
  it("allows a stub pack to simulate a deterministic match", () => {
    const pack = createStubPack();
    const home = participantId("home");
    const away = participantId("away");
    const input: MatchInput<StubSheet> = {
      participants: [home, away],
      sheet: { homeStrength: 3, awayStrength: 3 },
    };

    const a = pack.matchEngine.simulate(input, createRng(42));
    const b = pack.matchEngine.simulate(input, createRng(42));
    const c = pack.matchEngine.simulate(input, createRng(99));

    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(Object.keys(a.scores)).toEqual(["home", "away"]);
    expect(pack.id).toBe("stub");
    expect(pack.athleteModel.createDefaultAttributes()).toEqual({ skill: 10 });
  });
});
