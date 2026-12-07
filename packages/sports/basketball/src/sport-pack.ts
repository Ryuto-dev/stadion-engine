// SPDX-License-Identifier: AGPL-3.0-or-later
import type { SportPack } from "@stadion-engine/kernel";
import type { BasketballAttributes } from "./attributes.js";
import { createBasketballAthleteModel } from "./athlete-model.js";
import type { BasketballMatchResult } from "./match-engine.js";
import { createBasketballLevel1Engine } from "./match-engine.js";
import type { BasketballMatchSheet } from "./sheet.js";
import { DEFAULT_LEVEL1_PARAMS, type Level1Params } from "./strength.js";

export function createBasketballSportPack(
  params: Level1Params = DEFAULT_LEVEL1_PARAMS,
): SportPack<BasketballMatchSheet, BasketballMatchResult, BasketballAttributes> {
  return {
    id: "basketball",
    version: "0.1.0",
    matchEngine: createBasketballLevel1Engine(params),
    competitionRules: {
      // Win/loss league: regulation ties are resolved in overtime by the engine.
      points: { win: 1, draw: 0, loss: 0 },
      tieBreakers: ["points", "scoreDifference", "scoreFor", "headToHead", "participantName"],
    },
    athleteModel: createBasketballAthleteModel(),
    generators: { id: "basketball-universe-v1" },
  };
}
