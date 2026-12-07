// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { runFootballSeason, runFootballSeasons } from "./season.js";

describe("runFootballSeason", () => {
  it("produces a complete deterministic table for 8 teams", () => {
    const a = runFootballSeason({ seed: 42, teams: 8 });
    const b = runFootballSeason({ seed: 42, teams: 8 });

    expect(a.standings).toEqual(b.standings);
    expect(a.marketEvents).toEqual(b.marketEvents);
    expect(a.standings).toHaveLength(8);
    expect(a.standings.every((row) => row.played === 14)).toBe(true);
    expect(a.standings[0]?.points).toBeGreaterThan(0);
    expect(a.marketEvents.length).toBeGreaterThan(0);
  });
});

describe("runFootballSeasons", () => {
  it("runs 20 seasons quickly without unbounded ability inflation", () => {
    const report = runFootballSeasons({ seed: 7, teams: 10, seasons: 20 });

    expect(report.elapsedMs).toBeLessThan(15_000);
    expect(report.averageCurrentAbilitySeries).toHaveLength(20);

    const first = report.averageCurrentAbilitySeries[0] ?? 0;
    const last =
      report.averageCurrentAbilitySeries[report.averageCurrentAbilitySeries.length - 1] ?? 0;

    // Aging + soft caps should prevent runaway growth.
    expect(last).toBeLessThan(first + 25);
    expect(Math.max(...report.averageCurrentAbilitySeries)).toBeLessThan(180);

    // Champions should not be the exact same club every season.
    expect(new Set(report.championIds).size).toBeGreaterThan(1);
  });
});
