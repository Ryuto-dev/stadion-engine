// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { calibrateLevel1 } from "./calibrate.js";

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
