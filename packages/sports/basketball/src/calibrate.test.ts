// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { calibrateLevel1 } from "./calibrate.js";

describe("basketball calibrateLevel1", () => {
  it("hits level-1 bands for equal teams over 10k matches", () => {
    const report = calibrateLevel1({ matches: 10_000, seed: 42 });

    expect(report.averageTotalPoints).toBeGreaterThanOrEqual(205);
    expect(report.averageTotalPoints).toBeLessThanOrEqual(235);
    expect(report.homeWinRate).toBeGreaterThanOrEqual(0.52);
    expect(report.homeWinRate).toBeLessThanOrEqual(0.65);
    expect(report.overtimeRate).toBeGreaterThanOrEqual(0.02);
    expect(report.overtimeRate).toBeLessThanOrEqual(0.1);
    expect(report.awayWinRate + report.homeWinRate).toBeCloseTo(1, 5);
  });

  it("is reproducible for the same seed", () => {
    const a = calibrateLevel1({ matches: 500, seed: 123 });
    const b = calibrateLevel1({ matches: 500, seed: 123 });
    expect(a).toEqual(b);
  });
});
