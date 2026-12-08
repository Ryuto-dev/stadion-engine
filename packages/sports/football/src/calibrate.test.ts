// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import {
  calibrateLevel1,
  calibrateLevel2,
  calibrateLevel2AttackingVsDefensive,
  createBalancedLineup,
} from "./calibrate.js";
import { DEFAULT_FOOTBALL_TACTICS, FOOTBALL_STRATEGY_PRESETS } from "./tactics.js";

describe("calibrateLevel1", () => {
  it("hits milestone 1 bands for equal teams over 10k matches", () => {
    const report = calibrateLevel1({ matches: 10_000, seed: 42 });

    expect(report.averageGoals).toBeGreaterThanOrEqual(2.5);
    expect(report.averageGoals).toBeLessThanOrEqual(2.9);
    expect(report.homeWinRate).toBeGreaterThanOrEqual(0.4);
    expect(report.homeWinRate).toBeLessThanOrEqual(0.48);
    expect(report.drawRate).toBeGreaterThanOrEqual(0.22);
    expect(report.drawRate).toBeLessThanOrEqual(0.3);
  });

  it("is reproducible for the same seed", () => {
    const a = calibrateLevel1({ matches: 500, seed: 123 });
    const b = calibrateLevel1({ matches: 500, seed: 123 });
    expect(a).toEqual(b);
  });
});

describe("calibrateLevel2", () => {
  it("keeps balanced tactics near level-1 bands and event volume bands", () => {
    const report = calibrateLevel2({ matches: 5_000, seed: 42 });
    expect(report.averageGoals).toBeGreaterThanOrEqual(2.4);
    expect(report.averageGoals).toBeLessThanOrEqual(3.0);
    expect(report.homeWinRate).toBeGreaterThanOrEqual(0.38);
    expect(report.homeWinRate).toBeLessThanOrEqual(0.5);
    expect(report.events.shots).toBeGreaterThanOrEqual(7.5);
    expect(report.events.shots).toBeLessThanOrEqual(11);
    expect(report.events.chances).toBeGreaterThanOrEqual(10);
    expect(report.events.chances).toBeLessThanOrEqual(14);
    expect(report.events.yellowCards).toBeGreaterThanOrEqual(3);
    expect(report.events.yellowCards).toBeLessThanOrEqual(5.5);
    expect(report.events.redCards).toBeGreaterThanOrEqual(0.05);
    expect(report.events.redCards).toBeLessThanOrEqual(0.35);
  });

  it("raises home wins when home attacks and away defends", () => {
    const balanced = calibrateLevel2({ matches: 3_000, seed: 7 });
    const contrast = calibrateLevel2AttackingVsDefensive({ matches: 3_000, seed: 7 });
    expect(contrast.homeWinRate).toBeGreaterThan(balanced.homeWinRate);
  });

  it("gives the attacking home side more shots than a defensive home side", () => {
    const attacking = calibrateLevel2({
      matches: 4_000,
      seed: 11,
      homeTactics: FOOTBALL_STRATEGY_PRESETS.attacking,
      awayTactics: FOOTBALL_STRATEGY_PRESETS.balanced,
      homeTacticsLabel: "attacking",
    });
    const defensive = calibrateLevel2({
      matches: 4_000,
      seed: 11,
      homeTactics: FOOTBALL_STRATEGY_PRESETS.defensive,
      awayTactics: FOOTBALL_STRATEGY_PRESETS.balanced,
      homeTacticsLabel: "defensive",
    });
    expect(attacking.events.homeShots).toBeGreaterThan(defensive.events.homeShots);
    expect(attacking.events.homeChances).toBeGreaterThan(defensive.events.homeChances);
  });

  it("raises yellow cards when home presses high", () => {
    const calm = calibrateLevel2({
      matches: 4_000,
      seed: 19,
      homeTactics: { ...DEFAULT_FOOTBALL_TACTICS, pressing: 25 },
      awayTactics: DEFAULT_FOOTBALL_TACTICS,
      homeTacticsLabel: "low-press",
    });
    const press = calibrateLevel2({
      matches: 4_000,
      seed: 19,
      homeTactics: { ...DEFAULT_FOOTBALL_TACTICS, pressing: 90 },
      awayTactics: DEFAULT_FOOTBALL_TACTICS,
      homeTacticsLabel: "high-press",
    });
    expect(press.events.homeYellowCards).toBeGreaterThan(calm.events.homeYellowCards);
  });

  it("dampens shot volume when the home lineup is fatigued", () => {
    const fresh = calibrateLevel2({
      matches: 3_000,
      seed: 23,
      homeLineup: createBalancedLineup("home").map((player) => ({
        ...player,
        form: 1.1,
        fatigue: 0,
      })),
    });
    const tired = calibrateLevel2({
      matches: 3_000,
      seed: 23,
      homeLineup: createBalancedLineup("home").map((player) => ({
        ...player,
        form: 0.85,
        fatigue: 90,
      })),
    });
    expect(tired.events.homeShots).toBeLessThan(fresh.events.homeShots);
    expect(tired.events.homeYellowCards).toBeGreaterThanOrEqual(fresh.events.homeYellowCards);
  });
});
