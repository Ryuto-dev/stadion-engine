// SPDX-License-Identifier: AGPL-3.0-or-later
import type { AthleteId } from "@stadion-engine/kernel";
import type { FootballAttributes, FootballPosition } from "./attributes.js";

/** One starter in a Level-1 football line-up. */
export interface FootballLineupPlayer {
  athleteId: AthleteId;
  position: FootballPosition;
  attributes: FootballAttributes;
  /** Form multiplier; defaults to 1 when omitted. */
  form?: number;
}

/**
 * Sport-pack match sheet: home is participants[0], away is participants[1].
 * Level 1 expects 11 starters per side.
 */
export interface FootballMatchSheet {
  home: readonly FootballLineupPlayer[];
  away: readonly FootballLineupPlayer[];
}
