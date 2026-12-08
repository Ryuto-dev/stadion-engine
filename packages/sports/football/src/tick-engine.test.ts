// SPDX-License-Identifier: AGPL-3.0-or-later
import { createRng, participantId, type MatchInput } from "@stadion-engine/kernel";
import { describe, expect, it } from "vitest";
import { createBalancedLineup } from "./calibrate.js";
import type { FootballMatchSheet } from "./sheet.js";
import { FOOTBALL_STRATEGY_PRESETS } from "./tactics.js";
import { createFootballLevel3Engine, possessionPhase } from "./tick-engine.js";
import { PITCH_LENGTH } from "./pitch.js";

describe("possessionPhase", () => {
  it("maps ball thirds for each side", () => {
    expect(possessionPhase("home", 10)).toBe("buildup");
    expect(possessionPhase("home", PITCH_LENGTH / 2)).toBe("progress");
    expect(possessionPhase("home", PITCH_LENGTH - 5)).toBe("final");
    expect(possessionPhase("away", PITCH_LENGTH - 5)).toBe("buildup");
    expect(possessionPhase("away", 5)).toBe("final");
  });
});

describe("football level-3 tick engine", () => {
  it("emits 90 pitch frames with phases and is deterministic", () => {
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
    expect(a.frames.every((frame) => ["buildup", "progress", "final"].includes(frame.phase))).toBe(
      true,
    );
    const mid = a.frames[44];
    const last = a.frames[89];
    expect(last).toBeDefined();
    expect(mid?.players).toHaveLength(22);
    expect(last?.players).toHaveLength(22);
    const moved = (mid?.players ?? []).some((player, index) => {
      const base = a.kickoffPlayers[index];
      return base !== undefined && (player.x !== base.x || player.y !== base.y);
    });
    expect(moved).toBe(true);
    expect((last?.homeScore ?? 0) + (last?.awayScore ?? 0)).toBe(
      (a.scores[participantId("home")] ?? 0) + (a.scores[participantId("away")] ?? 0),
    );
  });

  it("produces a chance ladder (chances >= shots >= goals)", () => {
    const engine = createFootballLevel3Engine();
    const input: MatchInput<FootballMatchSheet> = {
      participants: [participantId("home"), participantId("away")],
      sheet: {
        home: createBalancedLineup("home"),
        away: createBalancedLineup("away"),
        homeTactics: FOOTBALL_STRATEGY_PRESETS.attacking,
      },
    };
    let chances = 0;
    let shots = 0;
    let goals = 0;
    for (let i = 0; i < 200; i += 1) {
      const result = engine.simulate(input, createRng((42 + i * 17) >>> 0));
      for (const event of result.events) {
        if (event.kind === "chance") chances += 1;
        else if (event.kind === "shot") shots += 1;
        else if (event.kind === "goal") goals += 1;
      }
    }
    expect(chances).toBeGreaterThan(0);
    expect(chances).toBeGreaterThanOrEqual(shots);
    expect(shots).toBeGreaterThanOrEqual(goals);
  });

  it("lets an attacking home side outscore a defensive home side over a batch", () => {
    const engine = createFootballLevel3Engine();
    const homeId = participantId("home");
    const awayId = participantId("away");
    const away = createBalancedLineup("away");

    const run = (homeTactics: (typeof FOOTBALL_STRATEGY_PRESETS)["attacking"]) => {
      let goals = 0;
      for (let i = 0; i < 400; i += 1) {
        const result = engine.simulate(
          {
            participants: [homeId, awayId],
            sheet: {
              home: createBalancedLineup("home"),
              away,
              homeTactics,
              awayTactics: FOOTBALL_STRATEGY_PRESETS.balanced,
            },
          },
          createRng((11 + i * 97) >>> 0),
        );
        goals += result.scores[homeId] ?? 0;
      }
      return goals;
    };

    expect(run(FOOTBALL_STRATEGY_PRESETS.attacking)).toBeGreaterThan(
      run(FOOTBALL_STRATEGY_PRESETS.defensive),
    );
  });

  it("visits buildup and final phases across a match", () => {
    const engine = createFootballLevel3Engine();
    const result = engine.simulate(
      {
        participants: [participantId("home"), participantId("away")],
        sheet: {
          home: createBalancedLineup("home"),
          away: createBalancedLineup("away"),
        },
      },
      createRng(7),
    );
    const phases = new Set(result.frames.map((frame) => frame.phase));
    expect(phases.has("buildup")).toBe(true);
    expect(phases.has("progress") || phases.has("final")).toBe(true);
  });
});
