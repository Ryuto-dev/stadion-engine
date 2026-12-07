// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { createRng } from "./rng.js";

describe("createRng", () => {
  it("mesma seed gera a mesma sequência", () => {
    const a = createRng(42);
    const b = createRng(42);

    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());

    expect(seqA).toEqual(seqB);
  });

  it("seeds diferentes divergem", () => {
    const a = createRng(1);
    const b = createRng(2);

    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());

    expect(seqA).not.toEqual(seqB);
  });

  it("valores ficam em [0, 1)", () => {
    const rng = createRng(123);
    for (let i = 0; i < 1000; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("distribuição aproximadamente uniforme em 100 mil amostras", () => {
    const rng = createRng(7);
    const buckets = new Array<number>(10).fill(0);
    const n = 100_000;

    for (let i = 0; i < n; i++) {
      const v = rng.next();
      const bucket = Math.min(9, Math.floor(v * 10));
      buckets[bucket] = (buckets[bucket] ?? 0) + 1;
    }

    const expected = n / 10;
    const tolerance = expected * 0.05; // ±5%
    for (const count of buckets) {
      expect(count).toBeGreaterThan(expected - tolerance);
      expect(count).toBeLessThan(expected + tolerance);
    }
  });
});
