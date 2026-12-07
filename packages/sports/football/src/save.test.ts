// SPDX-License-Identifier: AGPL-3.0-or-later
import { SqliteSaveGameRepository } from "@stadion-engine/persist";
import { describe, expect, it } from "vitest";
import {
  createFootballSaveGame,
  rehydrateFootballPayload,
  type FootballSavePayload,
} from "./save.js";
import { runFootballSeason } from "./season.js";

describe("football save round-trip", () => {
  it("persists and restores a season table", () => {
    const result = runFootballSeason({ seed: 42, teams: 6 });
    const game = createFootballSaveGame({
      id: "demo",
      seed: 42,
      result,
      label: "test",
    });

    const repo = new SqliteSaveGameRepository(":memory:");
    repo.save(game);
    const loaded = repo.load<FootballSavePayload>(game.meta.id);
    expect(loaded).not.toBeNull();

    const payload = rehydrateFootballPayload(loaded!.payload);
    expect(payload.standings).toEqual(result.standings);
    expect(payload.universe.participants).toHaveLength(6);
    repo.close();
  });
});
