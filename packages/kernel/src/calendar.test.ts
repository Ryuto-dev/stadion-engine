// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { generateRoundRobinFixtures } from "./calendar.js";
import { competitionId, participantId } from "./ids.js";

describe("generateRoundRobinFixtures", () => {
  it("creates a double round-robin for four clubs", () => {
    const participants = [1, 2, 3, 4].map((n) => participantId(`c${n}`));
    const fixtures = generateRoundRobinFixtures({
      competitionId: competitionId("league"),
      participantIds: participants,
      legs: 2,
    });

    // 4 teams, each plays each other twice => 12 matches
    expect(fixtures).toHaveLength(12);
    expect(new Set(fixtures.map((f) => f.round)).size).toBe(6);

    const pairCounts = new Map<string, number>();
    for (const fixture of fixtures) {
      const [home, away] = fixture.participantIds;
      const key = [home, away].sort().join(":");
      pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
      expect(fixture.participantIds).toHaveLength(2);
      expect(home).not.toBe(away);
    }
    expect([...pairCounts.values()].every((count) => count === 2)).toBe(true);
  });

  it("skips bye slots for odd participant counts", () => {
    const participants = [1, 2, 3].map((n) => participantId(`c${n}`));
    const fixtures = generateRoundRobinFixtures({
      competitionId: competitionId("league"),
      participantIds: participants,
      legs: 1,
    });
    // 3 teams single RR => 3 matches
    expect(fixtures).toHaveLength(3);
  });
});
