// SPDX-License-Identifier: AGPL-3.0-or-later
import type { AthleteModel } from "@stadion-engine/kernel";
import {
  BASKETBALL_ATTRIBUTE_KEYS,
  BASKETBALL_POSITIONS,
  createDefaultBasketballAttributes,
  type BasketballAttributes,
} from "./attributes.js";

export function createBasketballAthleteModel(): AthleteModel<BasketballAttributes> {
  return {
    positions: BASKETBALL_POSITIONS,
    attributeKeys: BASKETBALL_ATTRIBUTE_KEYS,
    createDefaultAttributes: () => createDefaultBasketballAttributes(),
  };
}
