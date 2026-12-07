// SPDX-License-Identifier: AGPL-3.0-or-later
import type { AthleteId } from "@stadion-engine/kernel";
import type { BasketballAttributes, BasketballPosition } from "./attributes.js";

export interface BasketballLineupPlayer {
  athleteId: AthleteId;
  position: BasketballPosition;
  attributes: BasketballAttributes;
  currentAbility: number;
  form: number;
  fatigue: number;
}

export interface BasketballMatchSheet {
  home: BasketballLineupPlayer[];
  away: BasketballLineupPlayer[];
}
