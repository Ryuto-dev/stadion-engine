// SPDX-License-Identifier: AGPL-3.0-or-later
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { formatValidationIssues } from "./format.js";
import { exportDataPackToDirectory, loadDataPackFromDirectory } from "./io.js";
import { loadDataPackFromFileMap } from "./load-contents.js";

const sampleDir = fileURLToPath(new URL("../fixtures/sample-fictional", import.meta.url));

describe("data pack v1", () => {
  it("loads and validates the sample fictional pack", () => {
    const result = loadDataPackFromDirectory(sampleDir);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error(formatValidationIssues(result.errors));
    }
    expect(result.pack.manifest.id).toBe("sample-fictional");
    expect(result.pack.teams).toHaveLength(4);
    expect(result.pack.athletes.length).toBeGreaterThanOrEqual(44);
    expect(result.pack.competitions[0]?.teamIds).toHaveLength(4);
  });

  it("round-trips export/import", () => {
    const loaded = loadDataPackFromDirectory(sampleDir);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;

    const dir = mkdtempSync(join(tmpdir(), "stadion-pack-"));
    try {
      exportDataPackToDirectory(loaded.pack, dir);
      const again = loadDataPackFromDirectory(dir);
      expect(again.ok).toBe(true);
      if (!again.ok) return;
      expect(again.pack.teams).toEqual(loaded.pack.teams);
      expect(again.pack.athletes).toEqual(loaded.pack.athletes);
      expect(again.pack.competitions).toEqual(loaded.pack.competitions);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("loads from a browser-style file map with a shared root folder", () => {
    const map = new Map<string, string>([
      ["sample-fictional/manifest.json", readFileSync(join(sampleDir, "manifest.json"), "utf8")],
      ["sample-fictional/teams.csv", readFileSync(join(sampleDir, "teams.csv"), "utf8")],
      ["sample-fictional/athletes.csv", readFileSync(join(sampleDir, "athletes.csv"), "utf8")],
      [
        "sample-fictional/competitions.json",
        readFileSync(join(sampleDir, "competitions.json"), "utf8"),
      ],
    ]);
    const result = loadDataPackFromFileMap(map);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error(formatValidationIssues(result.errors));
    }
    expect(result.pack.manifest.id).toBe("sample-fictional");
    expect(result.pack.teams).toHaveLength(4);
  });
});
