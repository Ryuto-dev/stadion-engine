// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Rng } from "./rng.js";

/**
 * Samples a Poisson random variable with mean `lambda` using Knuth's algorithm.
 * Efficient for small-to-moderate lambdas; for large means prefer composing sums.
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
