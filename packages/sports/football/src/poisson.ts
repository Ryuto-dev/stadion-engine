// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Rng } from "@stadion-engine/kernel";

/**
 * Samples a Poisson random variable with mean `lambda` using Knuth's algorithm.
 * Suitable for small football scoreline lambdas (~0–5).
 */
export function samplePoisson(lambda: number, rng: Rng): number {
  if (!(lambda > 0)) {
    return 0;
  }

  const limit = Math.exp(-lambda);
  let count = 0;
  let product = 1;

  do {
    count += 1;
    product *= rng.next();
  } while (product > limit);

  return count - 1;
}
