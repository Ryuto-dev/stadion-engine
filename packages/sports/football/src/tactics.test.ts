// SPDX-License-Identifier: AGPL-3.0-or-later
import { createRng, participantId, type MatchInput } from "@stadion-engine/kernel";
import { describe, expect, it } from "vitest";
import { createBalancedLineup } from "./calibrate.js";
import { createFootballLevel2Engine } from "./match-engine.js";
import type { FootballMatchSheet } from "./sheet.js";
import { applyTacticsToStrength, computeExpectedGoals, computeTeamStrength } from "./strength.js";
import {
  computeTacticalModifiers,
  FOOTBALL_STRATEGY_PRESETS,
  tacticsFromStrategyId,
} from "./tactics.js";

describe("football tactics level 2", () => {
  it("raises attack for attacking mentality vs defensive", () => {
    const base = computeTeamStrength(createBalancedLineup("base"));
    const attacking = applyTacticsToStrength(base, FOOTBALL_STRATEGY_PRESETS.attacking);
    const defensive = applyTacticsToStrength(base, FOOTBALL_STRATEGY_PRESETS.defensive);
    expect(attacking.atk).toBeGreaterThan(defensive.atk);
    expect(defensive.def).toBeGreaterThan(attacking.def);
  });

  it("shifts expected goals when only home tactics change", () => {
    const strength = computeTeamStrength(createBalancedLineup("side"));
    const balanced = computeExpectedGoals(strength, strength);
    const homeBoosted = computeExpectedGoals(
      applyTacticsToStrength(strength, FOOTBALL_STRATEGY_PRESETS.attacking),
      applyTacticsToStrength(strength, FOOTBALL_STRATEGY_PRESETS.defensive),
    );
    expect(homeBoosted.home).toBeGreaterThan(balanced.home);
  });

  it("maps strategy ids to presets", () => {
    expect(tacticsFromStrategyId("attacking")).toEqual(FOOTBALL_STRATEGY_PRESETS.attacking);
    expect(tacticsFromStrategyId("unknown").mentality).toBe(50);
  });

  it("keeps modifiers bounded", () => {
    const mods = computeTacticalModifiers({
      mentality: 100,
      pressing: 100,
      defensiveLine: 100,
      width: 100,
    });
    expect(mods.attackFactor).toBeLessThanOrEqual(1.3);
    expect(mods.defenseFactor).toBeGreaterThanOrEqual(0.75);
  });

  it("level-2 engine is deterministic", () => {
    const engine = createFootballLevel2Engine();
    const sheet: FootballMatchSheet = {
      home: createBalancedLineup("home"),
      away: createBalancedLineup("away"),
      homeTactics: FOOTBALL_STRATEGY_PRESETS.attacking,
      awayTactics: FOOTBALL_STRATEGY_PRESETS.defensive,
    };
    const input: MatchInput<FootballMatchSheet> = {
      participants: [participantId("home"), participantId("away")],
      sheet,
    };
    expect(engine.simulate(input, createRng(11))).toEqual(engine.simulate(input, createRng(11)));
  });
});
