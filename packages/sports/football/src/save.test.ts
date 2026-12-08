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

  it("round-trips datapack graphics overrides on the payload", () => {
    const result = runFootballSeason({ seed: 7, teams: 4 });
    const teamId = result.universe.participants[0]!.id;
    const game = createFootballSaveGame({
      id: "pack-branding",
      seed: 7,
      result,
      label: "branded",
    });
    game.payload.packId = "sample-fictional";
    game.payload.packName = "Sample Fictional";
    game.payload.graphicsOverrides = [
      {
        teamId,
        colors: { primary: "#112233", secondary: "#445566", accent: "#778899" },
        crest: { kind: "image", src: "data:image/png;base64,abc" },
      },
    ];

    const repo = new SqliteSaveGameRepository(":memory:");
    repo.save(game);
    const loaded = repo.load<FootballSavePayload>(game.meta.id);
    expect(loaded).not.toBeNull();

    const payload = rehydrateFootballPayload(loaded!.payload);
    expect(payload.packId).toBe("sample-fictional");
    expect(payload.packName).toBe("Sample Fictional");
    expect(payload.graphicsOverrides?.[0]?.teamId).toBe(teamId);
    expect(payload.graphicsOverrides?.[0]?.colors?.primary).toBe("#112233");
    expect(payload.graphicsOverrides?.[0]?.crest).toEqual({
      kind: "image",
      src: "data:image/png;base64,abc",
    });
    repo.close();
  });
});
