// SPDX-License-Identifier: AGPL-3.0-or-later
import { loadDataPackFromDirectory } from "@stadion-engine/data/node";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { footballUniverseFromDataPack } from "./from-datapack.js";
import { simulateFootballSeason } from "./season.js";

const sampleDir = fileURLToPath(
  new URL("../../../data/fixtures/sample-fictional", import.meta.url),
);

describe("footballUniverseFromDataPack", () => {
  it("simulates a season from the sample pack", () => {
    const loaded = loadDataPackFromDirectory(sampleDir);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;

    const universe = footballUniverseFromDataPack(loaded.pack, { seasonYear: 2026 });
    const result = simulateFootballSeason(universe, 42);
    expect(result.standings).toHaveLength(4);
    expect(result.standings.every((row) => row.played === 6)).toBe(true);
  });
});
