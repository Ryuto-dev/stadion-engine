// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  athleteId,
  competitionId,
  fixtureId,
  participantId,
  type Athlete,
  type Competition,
  type Fixture,
  type Participant,
  type SaveGame,
  type StandingRow,
} from "@stadion-engine/kernel";
import type { FootballAttributes } from "./attributes.js";
import type { FootballUniverse } from "./generate.js";
import { createFootballSportPack } from "./sport-pack.js";
import type { MarketEvent } from "./market-ai.js";
import type { SeasonResult } from "./season.js";

export const FOOTBALL_ENGINE_VERSION = "0.0.0-dev";

export interface FootballSavePayload {
  universe: FootballUniverse;
  standings: StandingRow[];
  fixtures: Fixture[];
  /** Transfer window log from the season that produced this save. */
  marketEvents?: MarketEvent[];
}

function rehydrateParticipant(raw: Participant): Participant {
  return {
    id: participantId(raw.id),
    name: raw.name,
    reputation: raw.reputation,
    squad: raw.squad.map((id) => athleteId(id)),
    finances: { ...raw.finances },
    ...(raw.defaultStrategyId === undefined ? {} : { defaultStrategyId: raw.defaultStrategyId }),
  };
}

function rehydrateAthlete(raw: Athlete<FootballAttributes>): Athlete<FootballAttributes> {
  return {
    ...raw,
    id: athleteId(raw.id),
    attributes: { ...raw.attributes },
    ...(raw.contract
      ? {
          contract: {
            ...raw.contract,
            participantId: participantId(raw.contract.participantId),
          },
        }
      : {}),
  };
}

function rehydrateCompetition(raw: Competition): Competition {
  return {
    ...raw,
    id: competitionId(raw.id),
    participantIds: raw.participantIds.map((id) => participantId(id)),
    format: { ...raw.format },
    tieBreakers: [...raw.tieBreakers],
  };
}

function rehydrateFixture(raw: Fixture): Fixture {
  return {
    ...raw,
    id: fixtureId(raw.id),
    competitionId: competitionId(raw.competitionId),
    participantIds: raw.participantIds.map((id) => participantId(id)),
    ...(raw.result === undefined ? {} : { result: raw.result }),
    ...(raw.scheduledOn === undefined ? {} : { scheduledOn: raw.scheduledOn }),
  };
}

function rehydrateStanding(raw: StandingRow): StandingRow {
  return {
    ...raw,
    participantId: participantId(raw.participantId),
  };
}

/** Rebuild branded ids after JSON deserialization. */
export function rehydrateFootballPayload(payload: FootballSavePayload): FootballSavePayload {
  const athletes: FootballUniverse["athletes"] = {};
  for (const [key, athlete] of Object.entries(payload.universe.athletes)) {
    athletes[key] = rehydrateAthlete(athlete);
  }

  return {
    universe: {
      seasonYear: payload.universe.seasonYear,
      participants: payload.universe.participants.map(rehydrateParticipant),
      athletes,
      competition: rehydrateCompetition(payload.universe.competition),
    },
    standings: payload.standings.map(rehydrateStanding),
    fixtures: payload.fixtures.map(rehydrateFixture),
    ...(payload.marketEvents === undefined
      ? {}
      : { marketEvents: payload.marketEvents.map((event) => ({ ...event })) }),
  };
}

export function createFootballSaveGame(options: {
  id: string;
  seed: number;
  result: SeasonResult;
  label?: string;
  createdAt?: string;
}): SaveGame<FootballSavePayload> {
  const pack = createFootballSportPack();
  const meta = {
    id: options.id,
    createdAt: options.createdAt ?? new Date().toISOString(),
    engineVersion: FOOTBALL_ENGINE_VERSION,
    sportId: pack.id,
    sportVersion: pack.version,
    seed: options.seed,
    ...(options.label === undefined ? {} : { label: options.label }),
  };

  return {
    meta,
    payload: {
      universe: options.result.universe,
      standings: options.result.standings,
      fixtures: options.result.fixtures,
      marketEvents: options.result.marketEvents.map((event) => ({ ...event })),
    },
  };
}
