// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { LocalSaveGameRepository, MemoryStorage } from "./localRepository";

describe("LocalSaveGameRepository", () => {
  it("round-trips save metadata and payload", () => {
    const repo = new LocalSaveGameRepository(new MemoryStorage());
    repo.save({
      meta: {
        id: "save-1",
        createdAt: "2026-12-07T12:00:00.000Z",
        engineVersion: "0.0.0-dev",
        sportId: "football",
        sportVersion: "0.0.0-dev",
        seed: 42,
        label: "Season 2027 · seed 42",
      },
      payload: { hello: "world", teams: 8 },
    });

    const loaded = repo.load<{ hello: string; teams: number }>("save-1");
    expect(loaded?.meta.label).toBe("Season 2027 · seed 42");
    expect(loaded?.payload).toEqual({ hello: "world", teams: 8 });
    expect(repo.list()).toHaveLength(1);

    expect(repo.delete("save-1")).toBe(true);
    expect(repo.load("save-1")).toBeNull();
    expect(repo.list()).toHaveLength(0);
  });
});
