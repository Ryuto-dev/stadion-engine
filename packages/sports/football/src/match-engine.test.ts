// SPDX-License-Identifier: AGPL-3.0-or-later
import { createRng, participantId, type MatchInput } from "@stadion-engine/kernel";
import { describe, expect, it } from "vitest";
import { createBalancedLineup } from "./calibrate.js";
import { createFootballLevel1Engine } from "./match-engine.js";
import { samplePoisson } from "./poisson.js";
import type { FootballMatchSheet } from "./sheet.js";
import { computeExpectedGoals, computeTeamStrength, DEFAULT_LEVEL1_PARAMS } from "./strength.js";
import { createFootballSportPack } from "./sport-pack.js";

function equalSheet(): FootballMatchSheet {
  return {
    home: createBalancedLineup("home"),
    away: createBalancedLineup("away"),
  };
}

describe("samplePoisson", () => {
  it("is deterministic for a fixed seed stream", () => {
    const a = createRng(7);
    const b = createRng(7);
    const seqA = Array.from({ length: 20 }, () => samplePoisson(1.3, a));
    const seqB = Array.from({ length: 20 }, () => samplePoisson(1.3, b));
    expect(seqA).toEqual(seqB);
  });
});

describe("computeTeamStrength", () => {
  it("gives equal balanced line-ups the same ratings", () => {
    const home = computeTeamStrength(createBalancedLineup("home"));
    const away = computeTeamStrength(createBalancedLineup("away"));
    expect(home).toEqual(away);
  });

  it("raises attack when forwards are stronger", () => {
    const base = createBalancedLineup("base");
    const stronger = createBalancedLineup("strong", 10).map((player) =>
      player.position === "fw"
        ? {
            ...player,
            attributes: { ...player.attributes, finishing: 18, shooting: 18 },
          }
        : player,
    );
    expect(computeTeamStrength(stronger).atk).toBeGreaterThan(computeTeamStrength(base).atk);
  });
});

describe("football level-1 match engine", () => {
  it("is deterministic for the same seed and input", () => {
    const engine = createFootballLevel1Engine();
    const input: MatchInput<FootballMatchSheet> = {
      participants: [participantId("home"), participantId("away")],
      sheet: equalSheet(),
    };

    const a = engine.simulate(input, createRng(42));
    const b = engine.simulate(input, createRng(42));
    expect(a).toEqual(b);
    expect(a.events.length).toBeGreaterThan(0);
    expect(a.expectedGoals.home).toBeGreaterThan(a.expectedGoals.away);
  });

  it("applies home advantage on equal teams", () => {
    const home = computeTeamStrength(createBalancedLineup("home"));
    const away = computeTeamStrength(createBalancedLineup("away"));
    const xg = computeExpectedGoals(home, away, DEFAULT_LEVEL1_PARAMS);
    expect(xg.home).toBeCloseTo(
      DEFAULT_LEVEL1_PARAMS.gBase * DEFAULT_LEVEL1_PARAMS.homeAdvantage,
      8,
    );
    expect(xg.away).toBeCloseTo(
      DEFAULT_LEVEL1_PARAMS.gBase / DEFAULT_LEVEL1_PARAMS.homeAdvantage,
      8,
    );
  });

  it("exposes a wired football sport pack", () => {
    const pack = createFootballSportPack();
    expect(pack.id).toBe("football");
    expect(pack.matchEngine.id).toBe("football-level-1");
    expect(pack.athleteModel.positions).toContain("fw");
  });
});
