// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { runBasketballSeason } from "./season.js";

describe("basketball season", () => {
  it("fills a complete double round-robin table", () => {
    const result = runBasketballSeason({ seed: 42, teams: 8 });
    expect(result.standings).toHaveLength(8);
    for (const row of result.standings) {
      expect(row.played).toBe(14);
      expect(row.drawn).toBe(0);
      expect(row.won + row.lost).toBe(14);
      expect(row.points).toBe(row.won);
    }
    const totalWins = result.standings.reduce((sum, row) => sum + row.won, 0);
    expect(totalWins).toBe((8 * 14) / 2);
  });

  it("is reproducible for the same seed", () => {
    const a = runBasketballSeason({ seed: 7, teams: 6 });
    const b = runBasketballSeason({ seed: 7, teams: 6 });
    expect(a.standings.map((row) => row.participantId)).toEqual(
      b.standings.map((row) => row.participantId),
    );
    expect(a.standings.map((row) => row.points)).toEqual(b.standings.map((row) => row.points));
  });
});
