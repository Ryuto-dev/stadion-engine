// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { competitionId, fixtureId, participantId } from "./ids.js";
import { applyFixtureResult, createEmptyStandings, sortStandings } from "./table.js";
import type { Fixture } from "./types.js";

const points = { win: 3, draw: 1, loss: 0 };

describe("league table", () => {
  it("applies results and sorts by points then score difference", () => {
    const a = participantId("a");
    const b = participantId("b");
    const c = participantId("c");
    const standings = createEmptyStandings([a, b, c]);

    const fixtures: Fixture[] = [
      {
        id: fixtureId("1"),
        competitionId: competitionId("L"),
        round: 1,
        participantIds: [a, b],
        result: { scores: { [a]: 2, [b]: 0 }, winner: a },
      },
      {
        id: fixtureId("2"),
        competitionId: competitionId("L"),
        round: 1,
        participantIds: [b, c],
        result: { scores: { [b]: 1, [c]: 1 }, winner: "draw" },
      },
      {
        id: fixtureId("3"),
        competitionId: competitionId("L"),
        round: 2,
        participantIds: [c, a],
        result: { scores: { [c]: 0, [a]: 3 }, winner: a },
      },
    ];

    for (const fixture of fixtures) {
      applyFixtureResult(standings, fixture, fixture.result!, points);
    }

    const sorted = sortStandings({
      standings,
      tieBreakers: ["points", "scoreDifference", "scoreFor", "participantName"],
      points,
      fixtures,
    });

    expect(sorted.map((row) => row.participantId)).toEqual(["a", "b", "c"]);
    expect(sorted[0]?.points).toBe(6);
    expect(sorted[0]?.scoreFor).toBe(5);
  });
});
