// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { runBasketballSeason } from "@stadion-engine/basketball";

describe("basketball CLI season reproducibility", () => {
  it("same seed produces identical standings and participant order", () => {
    const a = runBasketballSeason({ seed: 42, teams: 8 });
    const b = runBasketballSeason({ seed: 42, teams: 8 });
    expect(a.standings.map((row) => row.participantId)).toEqual(
      b.standings.map((row) => row.participantId),
    );
    expect(a.standings.map((row) => row.points)).toEqual(b.standings.map((row) => row.points));
  });

  it("different seeds produce different results", () => {
    const a = runBasketballSeason({ seed: 1, teams: 8 });
    const b = runBasketballSeason({ seed: 2, teams: 8 });
    expect(a.standings.map((row) => row.participantId)).not.toEqual(
      b.standings.map((row) => row.participantId),
    );
  });
});
