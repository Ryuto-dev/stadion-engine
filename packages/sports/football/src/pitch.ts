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

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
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

/**
 * Coarse per-frame shape: keep formation structure, drift toward the ball,
 * push the side in possession slightly up the pitch.
 */
export function shapePlayersForBall(
  base: readonly PitchPlayer[],
  ballX: number,
  ballY: number,
  possession: "home" | "away",
): PitchPlayer[] {
  return base.map((player) => {
    const follow =
      player.position === "gk"
        ? 0.06
        : player.position === "df"
          ? 0.22
          : player.position === "mf"
            ? 0.38
            : 0.55;
    const sideSign = player.side === "home" ? 1 : -1;
    const attackBias = player.side === possession ? 0.12 : -0.07;

    let x = player.x + (ballX - player.x) * follow * 0.4 + attackBias * sideSign * 10;
    let y = player.y + (ballY - player.y) * follow * 0.5;

    if (player.position === "gk") {
      x =
        player.side === "home"
          ? clamp(x, 4, 16)
          : clamp(x, PITCH_LENGTH - 16, PITCH_LENGTH - 4);
      y = clamp(y, 20, PITCH_WIDTH - 20);
    } else {
      x = clamp(x, 3, PITCH_LENGTH - 3);
      y = clamp(y, 3, PITCH_WIDTH - 3);
    }

    return { ...player, x, y };
  });
}
