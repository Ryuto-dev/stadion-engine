// SPDX-License-Identifier: AGPL-3.0-or-later

/** Stable 32-bit hash from team id + name (FNV-1a inspired). */
export function hashSeed(teamId: string, name: string): number {
  const input = `${teamId}\0${name}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Deterministic [0, 1) float from a seed and a channel index. */
export function seededUnit(seed: number, channel: number): number {
  let state = (seed + Math.imul(channel + 1, 0x9e3779b9)) >>> 0;
  state = Math.imul(state ^ (state >>> 16), 0x45d9f3b);
  state = Math.imul(state ^ (state >>> 16), 0x45d9f3b);
  state ^= state >>> 16;
  return (state >>> 0) / 4294967296;
}

export function seededInt(seed: number, channel: number, maxExclusive: number): number {
  if (maxExclusive <= 0) return 0;
  return Math.floor(seededUnit(seed, channel) * maxExclusive);
}
