// SPDX-License-Identifier: AGPL-3.0-or-later
import { createRng, participantId, type MatchInput } from "@stadion-engine/kernel";
import { describe, expect, it } from "vitest";
import { createBalancedLineup } from "./calibrate.js";
import type { FootballMatchSheet } from "./sheet.js";
import { createFootballLevel3Engine } from "./tick-engine.js";

describe("football level-3 tick engine", () => {
  it("emits 90 pitch frames and is deterministic", () => {
    const engine = createFootballLevel3Engine();
    const input: MatchInput<FootballMatchSheet> = {
      participants: [participantId("home"), participantId("away")],
      sheet: {
        home: createBalancedLineup("home"),
        away: createBalancedLineup("away"),
      },
    };
    const a = engine.simulate(input, createRng(99));
    const b = engine.simulate(input, createRng(99));
    expect(a).toEqual(b);
    expect(a.frames).toHaveLength(90);
    expect(a.kickoffPlayers).toHaveLength(22);
    expect(a.engineId).toBe("football-level-3");
    const mid = a.frames[44];
    const last = a.frames[89];
    expect(last).toBeDefined();
    expect(mid?.players).toHaveLength(22);
    expect(last?.players).toHaveLength(22);
    // Players should leave pure kickoff slots as the ball moves.
    const moved = (mid?.players ?? []).some((player, index) => {
      const base = a.kickoffPlayers[index];
      return base !== undefined && (player.x !== base.x || player.y !== base.y);
    });
    expect(moved).toBe(true);
    expect((last?.homeScore ?? 0) + (last?.awayScore ?? 0)).toBe(
      (a.scores[participantId("home")] ?? 0) + (a.scores[participantId("away")] ?? 0),
    );
  });
});
