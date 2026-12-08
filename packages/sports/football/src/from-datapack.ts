// SPDX-License-Identifier: AGPL-3.0-or-later
import type { DataPackV1 } from "@stadion-engine/data";
import {
  athleteId,
  competitionId,
  participantId,
  type Athlete,
  type Competition,
  type Participant,
  type TieBreakCriterion,
} from "@stadion-engine/kernel";
import { createDefaultFootballAttributes, type FootballAttributes } from "./attributes.js";
import type { FootballUniverse } from "./generate.js";

function attributesFromRow(row: Record<string, number>): FootballAttributes {
  const defaults = createDefaultFootballAttributes(10);
  return {
    finishing: row.finishing ?? defaults.finishing,
    shooting: row.shooting ?? defaults.shooting,
    passing: row.passing ?? defaults.passing,
    tackling: row.tackling ?? defaults.tackling,
    positioning: row.positioning ?? defaults.positioning,
    pace: row.pace ?? defaults.pace,
    stamina: row.stamina ?? defaults.stamina,
  };
}

/** Converts a validated football Data Pack into a playable universe. */
export function footballUniverseFromDataPack(
  pack: DataPackV1,
  options?: { seasonYear?: number; competitionId?: string },
): FootballUniverse {
  if (pack.manifest.sport !== "football") {
    throw new Error(`Expected football pack, got "${pack.manifest.sport}"`);
  }

  const seasonYear = options?.seasonYear ?? 2026;
  const competitionSource =
    pack.competitions.find((competition) => competition.id === options?.competitionId) ??
    pack.competitions[0];
  if (!competitionSource) {
    throw new Error("Data Pack has no competitions");
  }

  const athletes: Record<string, Athlete<FootballAttributes>> = {};
  const participants: Participant[] = pack.teams.map((team) => {
    const squadIds = pack.athletes
      .filter((athlete) => athlete.teamId === team.id)
      .map((athlete) => athleteId(athlete.id));

    return {
      id: participantId(team.id),
      name: team.name,
      reputation: team.reputation,
      squad: squadIds,
      defaultStrategyId: team.strategyId,
      finances: {
        balance: team.balance,
        transferBudget: team.transferBudget,
        wageBudget: team.wageBudget,
      },
    };
  });

  for (const row of pack.athletes) {
    athletes[row.id] = {
      id: athleteId(row.id),
      name: row.name,
      birthDate: row.birthDate,
      positions: row.positions,
      attributes: attributesFromRow(row.attributes),
      currentAbility: row.currentAbility,
      potentialAbility: row.potentialAbility,
      contract: {
        participantId: participantId(row.teamId),
        wage: row.wage,
        expiresOn: row.contractExpires,
      },
      form: 1,
      fatigue: 0,
      injuryDaysRemaining: 0,
      consistency: 50,
      bigGame: 50,
    };
  }

  const allowedTieBreakers = new Set<TieBreakCriterion>([
    "points",
    "scoreDifference",
    "scoreFor",
    "headToHead",
    "participantName",
  ]);
  const tieBreakers = competitionSource.tieBreakers.filter((value): value is TieBreakCriterion =>
    allowedTieBreakers.has(value as TieBreakCriterion),
  );

  const competition: Competition = {
    id: competitionId(competitionSource.id),
    name: competitionSource.name,
    format: { kind: "roundRobin", legs: competitionSource.legs },
    participantIds: competitionSource.teamIds.map((id) => participantId(id)),
    tieBreakers:
      tieBreakers.length > 0
        ? tieBreakers
        : ["points", "scoreDifference", "scoreFor", "headToHead", "participantName"],
  };

  return {
    seasonYear,
    participants: participants.filter((participant) =>
      competition.participantIds.includes(participant.id),
    ),
    athletes,
    competition,
  };
}
