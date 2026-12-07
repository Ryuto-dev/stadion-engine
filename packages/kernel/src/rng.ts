// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Injectable deterministic random number generator.
 * Values are in the half-open interval [0, 1).
 */
export interface Rng {
  next(): number;
  /** Current Mulberry32 state — use with createRng to resume a sequence. */
  state(): number;
}

/**
 * Creates a deterministic RNG from a seed (Mulberry32).
 * The same seed always yields the same sequence.
 * Passing a previously saved `state()` resumes that sequence.
 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  return {
    next(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    state(): number {
      return state >>> 0;
    },
  };
}
