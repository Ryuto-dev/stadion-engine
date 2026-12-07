// SPDX-License-Identifier: AGPL-3.0-or-later
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  exportDataPackToDirectory,
  formatValidationIssues,
  loadDataPackFromDirectory,
} from "./io.js";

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
});
