// SPDX-License-Identifier: AGPL-3.0-or-later
import type { AthleteModel } from "@stadion-engine/kernel";
import {
  createDefaultFootballAttributes,
  FOOTBALL_ATTRIBUTE_KEYS,
  FOOTBALL_POSITIONS,
  type FootballAttributes,
} from "./attributes.js";

export function createFootballAthleteModel(): AthleteModel<FootballAttributes> {
  return {
    positions: FOOTBALL_POSITIONS,
    attributeKeys: FOOTBALL_ATTRIBUTE_KEYS,
    createDefaultAttributes: () => createDefaultFootballAttributes(),
  };
}
