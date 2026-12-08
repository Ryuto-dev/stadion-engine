// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { deriveInbox } from "./deriveInbox";
import type { SeasonView } from "../worker/messages";

function stubSeason(overrides: Partial<SeasonView> = {}): SeasonView {
  return {
    seed: 1,
    teams: 2,
    seasonYear: 2026,
    standings: [
      {
        participantId: "a",
        name: "Alpha",
        played: 1,
        won: 1,
        drawn: 0,
        lost: 0,
        scoreFor: 2,
        scoreAgainst: 0,
        points: 3,
      },
    ],
    clubs: [],
    fixtures: [
      {
        id: "f1",
        round: 1,
        homeId: "a",
        awayId: "b",
        homeName: "Alpha",
        awayName: "Beta",
        homeScore: 2,
        awayScore: 0,
      },
    ],
    marketEvents: [
      {
        kind: "transfer",
        athleteId: "p1",
        athleteName: "Pat",
        detail: "Pat joined Alpha",
        fee: 1000,
      },
    ],
    phase: "playing",
    nextRound: 2,
    totalRounds: 2,
    lastPlayedRound: 1,
    transferWindowOpen: false,
    ...overrides,
  };
}

describe("deriveInbox", () => {
  it("includes season, market, and round items sorted newest first", () => {
    const items = deriveInbox(stubSeason());
    expect(items.some((item) => item.kind === "season")).toBe(true);
    expect(items.some((item) => item.kind === "transfer")).toBe(true);
    expect(items.some((item) => item.kind === "round")).toBe(true);
    expect(items[0]?.sortKey).toBeGreaterThanOrEqual(items[items.length - 1]?.sortKey ?? 0);
  });
});
