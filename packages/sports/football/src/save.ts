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
import type { CampaignPhase, FootballCampaign, SeasonResult } from "./season.js";

export const FOOTBALL_ENGINE_VERSION = "0.0.0-dev";

/** Mid-season fields — present when a campaign can still be advanced. */
export interface FootballCampaignSaveFields {
  seasonSeed: number;
  teams: number;
  nextRound: number;
  totalRounds: number;
  winterRound: number;
  winterDone: boolean;
  phase: CampaignPhase;
  rngState: number;
  rounds: number[];
}

export interface FootballSavePayload {
  universe: FootballUniverse;
  standings: StandingRow[];
  fixtures: Fixture[];
  /** Transfer window log from the season that produced this save. */
  marketEvents?: MarketEvent[];
  /** Observer campaign progress. Absent or `ended` = completed snapshot. */
  seasonSeed?: number;
  teams?: number;
  nextRound?: number;
  totalRounds?: number;
  winterRound?: number;
  winterDone?: boolean;
  phase?: CampaignPhase;
  rngState?: number;
  rounds?: number[];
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

function campaignFieldsFromPayload(
  payload: FootballSavePayload,
): FootballCampaignSaveFields | undefined {
  if (
    payload.phase === undefined ||
    payload.seasonSeed === undefined ||
    payload.teams === undefined ||
    payload.nextRound === undefined ||
    payload.totalRounds === undefined ||
    payload.winterRound === undefined ||
    payload.winterDone === undefined ||
    payload.rngState === undefined ||
    payload.rounds === undefined
  ) {
    return undefined;
  }
  return {
    seasonSeed: payload.seasonSeed,
    teams: payload.teams,
    nextRound: payload.nextRound,
    totalRounds: payload.totalRounds,
    winterRound: payload.winterRound,
    winterDone: payload.winterDone,
    phase: payload.phase,
    rngState: payload.rngState,
    rounds: [...payload.rounds],
  };
}

/** Rebuild branded ids after JSON deserialization. */
export function rehydrateFootballPayload(payload: FootballSavePayload): FootballSavePayload {
  const athletes: FootballUniverse["athletes"] = {};
  for (const [key, athlete] of Object.entries(payload.universe.athletes)) {
    athletes[key] = rehydrateAthlete(athlete);
  }

  const campaign = campaignFieldsFromPayload(payload);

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
    ...(campaign === undefined
      ? {}
      : {
          seasonSeed: campaign.seasonSeed,
          teams: campaign.teams,
          nextRound: campaign.nextRound,
          totalRounds: campaign.totalRounds,
          winterRound: campaign.winterRound,
          winterDone: campaign.winterDone,
          phase: campaign.phase,
          rngState: campaign.rngState,
          rounds: campaign.rounds,
        }),
  };
}

export function footballSavePayloadFromCampaign(campaign: FootballCampaign): FootballSavePayload {
  return {
    universe: campaign.universe,
    standings: campaign.standings,
    fixtures: campaign.fixtures,
    marketEvents: campaign.marketEvents.map((event) => ({ ...event })),
    seasonSeed: campaign.seasonSeed,
    teams: campaign.teams,
    nextRound: campaign.nextRound,
    totalRounds: campaign.totalRounds,
    winterRound: campaign.winterRound,
    winterDone: campaign.winterDone,
    phase: campaign.phase,
    rngState: campaign.rngState,
    rounds: [...campaign.rounds],
  };
}

/** Restore a pausable campaign from a save payload, or null if the save is a completed snapshot only. */
export function footballCampaignFromSavePayload(
  payload: FootballSavePayload,
  seed: number,
): FootballCampaign | null {
  const hydrated = rehydrateFootballPayload(payload);
  const fields = campaignFieldsFromPayload(hydrated);
  if (!fields || fields.phase === "ended") return null;

  return {
    universe: hydrated.universe,
    fixtures: hydrated.fixtures,
    standings: hydrated.standings,
    marketEvents: hydrated.marketEvents ?? [],
    seed,
    seasonSeed: fields.seasonSeed,
    teams: fields.teams,
    nextRound: fields.nextRound,
    totalRounds: fields.totalRounds,
    winterRound: fields.winterRound,
    winterDone: fields.winterDone,
    phase: fields.phase,
    rngState: fields.rngState,
    rounds: fields.rounds,
  };
}

export function createFootballSaveGame(options: {
  id: string;
  seed: number;
  label?: string;
  createdAt?: string;
  /** Completed (or partial) season snapshot. Required unless `payload` / `campaign` is set. */
  result?: SeasonResult;
  /** When set, persists observer mid-campaign fields for resume. */
  campaign?: FootballCampaign;
  /** Raw payload (e.g. from the desktop worker). */
  payload?: FootballSavePayload;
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

  if (options.payload) {
    return { meta, payload: options.payload };
  }

  if (options.campaign) {
    return {
      meta,
      payload: footballSavePayloadFromCampaign(options.campaign),
    };
  }

  if (!options.result) {
    throw new Error("createFootballSaveGame requires result, campaign, or payload");
  }

  return {
    meta,
    payload: {
      universe: options.result.universe,
      standings: options.result.standings,
      fixtures: options.result.fixtures,
      marketEvents: options.result.marketEvents.map((event) => ({ ...event })),
      phase: "ended",
    },
  };
}
