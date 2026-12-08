// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { createBalancedLineup } from "./calibrate.js";
import {
  computeMatchOccasion,
  consistencyFormDriftScale,
  hiddenReadinessFactor,
} from "./hidden.js";
import { recoverDaily } from "./progression.js";
import { computeTeamStrength } from "./strength.js";
import { generateAthlete } from "./generate.js";
import { createRng, participantId } from "@stadion-engine/kernel";

describe("hidden traits", () => {
  it("scores top clubs and top-table meetings as bigger occasions", () => {
    const routine = computeMatchOccasion({
      homeReputation: 2_500,
      awayReputation: 8_000,
      homeRank: 10,
      awayRank: 11,
      teamCount: 12,
    });
    const big = computeMatchOccasion({
      homeReputation: 8_500,
      awayReputation: 8_200,
      homeRank: 1,
      awayRank: 2,
      teamCount: 12,
    });
    expect(big).toBeGreaterThan(routine);
    expect(big).toBeGreaterThan(0.55);
  });

  it("raises readiness for high bigGame on big occasions", () => {
    const quiet = hiddenReadinessFactor(50, 90, 0);
    const clutch = hiddenReadinessFactor(50, 90, 1);
    const choke = hiddenReadinessFactor(50, 10, 1);
    expect(clutch).toBeGreaterThan(quiet);
    expect(clutch).toBeGreaterThan(choke);
  });

  it("boosts team strength for clutch lineups on big occasions", () => {
    const base = createBalancedLineup("side");
    const clutch = base.map((player) => ({ ...player, consistency: 50, bigGame: 95 }));
    const choke = base.map((player) => ({ ...player, consistency: 50, bigGame: 5 }));
    const clutchAtk = computeTeamStrength(clutch, { occasion: 1 }).atk;
    const chokeAtk = computeTeamStrength(choke, { occasion: 1 }).atk;
    const neutralAtk = computeTeamStrength(clutch, { occasion: 0 }).atk;
    expect(clutchAtk).toBeGreaterThan(chokeAtk);
    expect(clutchAtk).toBeGreaterThan(neutralAtk);
  });

  it("makes high consistency recover form more slowly toward baseline", () => {
    expect(consistencyFormDriftScale(100)).toBeLessThan(consistencyFormDriftScale(0));

    const base = generateAthlete(createRng(1), {
      id: "a-steady",
      clubId: participantId("club-1"),
      position: "mf",
      seasonYear: 2026,
      clubReputation: 5_000,
    });
    let steady = recoverDaily({ ...base, form: 0.85, consistency: 95 });
    let volatile = recoverDaily({ ...base, form: 0.85, consistency: 10 });
    for (let i = 0; i < 9; i += 1) {
      steady = recoverDaily(steady);
      volatile = recoverDaily(volatile);
    }
    // Volatile drifts farther toward 1 from the same start.
    expect(volatile.form - 0.85).toBeGreaterThan(steady.form - 0.85);
  });
});
