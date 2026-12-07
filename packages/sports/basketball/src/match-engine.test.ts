// SPDX-License-Identifier: AGPL-3.0-or-later
import { athleteId, createRng, participantId } from "@stadion-engine/kernel";
import { describe, expect, it } from "vitest";
import { createDefaultBasketballAttributes } from "./attributes.js";
import { createBasketballLevel1Engine } from "./match-engine.js";
import type { BasketballLineupPlayer } from "./sheet.js";

function starter(
  position: BasketballLineupPlayer["position"],
  ability = 120,
): BasketballLineupPlayer {
  return {
    athleteId: athleteId(`a-${position}-${ability}`),
    position,
    attributes: createDefaultBasketballAttributes(ability / 10),
    currentAbility: ability,
    form: 1,
    fatigue: 0,
  };
}

function five(ability: number): BasketballLineupPlayer[] {
  return [
    starter("pg", ability),
    starter("sg", ability),
    starter("sf", ability),
    starter("pf", ability),
    starter("c", ability),
  ];
}

describe("basketball level-1 match engine", () => {
  it("is deterministic for the same seed", () => {
    const engine = createBasketballLevel1Engine();
    const home = participantId("home");
    const away = participantId("away");
    const input = {
      participants: [home, away] as const,
      sheet: { home: five(120), away: five(110) },
    };
    const a = engine.simulate(input, createRng(99));
    const b = engine.simulate(input, createRng(99));
    expect(a).toEqual(b);
  });

  it("always produces a winner (no draws)", () => {
    const engine = createBasketballLevel1Engine();
    const home = participantId("home");
    const away = participantId("away");
    const input = {
      participants: [home, away] as const,
      sheet: { home: five(100), away: five(100) },
    };
    for (let seed = 1; seed <= 40; seed += 1) {
      const result = engine.simulate(input, createRng(seed));
      expect(result.winner).not.toBe("draw");
      expect(result.winner === home || result.winner === away).toBe(true);
      const homeScore = result.scores[home] ?? 0;
      const awayScore = result.scores[away] ?? 0;
      expect(homeScore).not.toBe(awayScore);
      expect(homeScore + awayScore).toBeGreaterThan(120);
    }
  });
});
