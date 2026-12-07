// SPDX-License-Identifier: AGPL-3.0-or-later
import type { FootballPosition } from "./attributes.js";
import type { FootballLineupPlayer } from "./sheet.js";

/** Pitch coordinates in metres (length × width). Home attacks toward +x. */
export const PITCH_LENGTH = 105;
export const PITCH_WIDTH = 68;

export interface PitchPoint {
  x: number;
  y: number;
}

/** Base formation slots for a 4-3-3 shape (home attacking right). */
const HOME_FORMATION_SLOTS: Record<FootballPosition, PitchPoint[]> = {
  gk: [{ x: 8, y: 34 }],
  df: [
    { x: 22, y: 12 },
    { x: 24, y: 26 },
    { x: 24, y: 42 },
    { x: 22, y: 56 },
  ],
  mf: [
    { x: 42, y: 20 },
    { x: 40, y: 34 },
    { x: 42, y: 48 },
  ],
  fw: [
    { x: 62, y: 16 },
    { x: 68, y: 34 },
    { x: 62, y: 52 },
  ],
};

function mirrorPoint(point: PitchPoint): PitchPoint {
  return { x: PITCH_LENGTH - point.x, y: PITCH_WIDTH - point.y };
}

export interface PitchPlayer {
  athleteId: string;
  position: FootballPosition;
  side: "home" | "away";
  x: number;
  y: number;
}

/** Places starters on a simple 4-3-3 grid for Level-3 visualisation. */
export function placeLineupOnPitch(
  lineup: readonly FootballLineupPlayer[],
  side: "home" | "away",
): PitchPlayer[] {
  const used = new Map<FootballPosition, number>();
  const players: PitchPlayer[] = [];

  for (const starter of lineup) {
    const slots = HOME_FORMATION_SLOTS[starter.position];
    const index = used.get(starter.position) ?? 0;
    used.set(starter.position, index + 1);
    const slot = slots[Math.min(index, slots.length - 1)] ?? { x: 40, y: 34 };
    const point = side === "home" ? slot : mirrorPoint(slot);
    players.push({
      athleteId: starter.athleteId,
      position: starter.position,
      side,
      x: point.x,
      y: point.y,
    });
  }

  return players;
}
