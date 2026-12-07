// SPDX-License-Identifier: AGPL-3.0-or-later
import type { SportPack } from "@stadion-engine/kernel";
import type { FootballAttributes } from "./attributes.js";
import { createFootballAthleteModel } from "./athlete-model.js";
import type { FootballMatchResult } from "./match-engine.js";
import { createFootballLevel2Engine } from "./match-engine.js";
import type { FootballMatchSheet } from "./sheet.js";
import { DEFAULT_LEVEL1_PARAMS, type Level1Params } from "./strength.js";

export function createFootballSportPack(
  params: Level1Params = DEFAULT_LEVEL1_PARAMS,
): SportPack<FootballMatchSheet, FootballMatchResult, FootballAttributes> {
  return {
    id: "football",
    version: "0.3.0",
    matchEngine: createFootballLevel2Engine(params),
    competitionRules: {
      points: { win: 3, draw: 1, loss: 0 },
      tieBreakers: ["points", "scoreDifference", "scoreFor", "headToHead", "participantName"],
    },
    athleteModel: createFootballAthleteModel(),
    generators: { id: "football-universe-v1" },
  };
}
