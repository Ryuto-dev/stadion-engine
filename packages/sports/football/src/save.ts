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
import { assignRoundRobinDates } from "./dates.js";
import type { FootballUniverse } from "./generate.js";
import type { MarketEvent } from "./market-ai.js";
import type { FootballLineupSlot } from "./lineup.js";
import type { CampaignPhase, FootballCampaign, SeasonResult } from "./season.js";
import { createFootballSportPack } from "./sport-pack.js";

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
  currentDate: string;
  seasonStartDate: string;
  winterDate: string;
  managedClubId?: string;
  lineupByClubId?: Record<string, FootballLineupSlot[]>;
}

/** Serializable crest from a datapack (SVG markup or image data URL). */
export type FootballSaveCrest = { kind: "svg"; markup: string } | { kind: "image"; src: string };

/** Club branding snapshot so UI can restore pack logos/colors without the folder. */
export interface FootballSaveGraphicsOverride {
  teamId: string;
  colors?: { primary?: string; secondary?: string; accent?: string };
  crest?: FootballSaveCrest;
  kits?: {
    home?: {
      style?: string;
      shirt?: string;
      shorts?: string;
      socks?: string;
      trim?: string;
      markup?: string;
    };
    away?: {
      style?: string;
      shirt?: string;
      shorts?: string;
      socks?: string;
      trim?: string;
      markup?: string;
    };
  };
}

export interface FootballSavePayload {
  universe: FootballUniverse;
  standings: StandingRow[];
  fixtures: Fixture[];
  /** Transfer window log from the season that produced this save. */
  marketEvents?: MarketEvent[];
  /** Observer/manager campaign progress. Absent or `ended` = completed snapshot. */
  seasonSeed?: number;
  teams?: number;
  nextRound?: number;
  totalRounds?: number;
  winterRound?: number;
  winterDone?: boolean;
  phase?: CampaignPhase;
  rngState?: number;
  rounds?: number[];
  currentDate?: string;
  seasonStartDate?: string;
  winterDate?: string;
  managedClubId?: string;
  lineupByClubId?: Record<string, FootballLineupSlot[]>;
  /** Datapack id/name for UI context after load. */
  packId?: string;
  packName?: string;
  /** Resolved branding overrides (crests as svg/image) captured at save time. */
  graphicsOverrides?: FootballSaveGraphicsOverride[];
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

function synthesizeCalendarFields(
  payload: FootballSavePayload,
): Pick<FootballCampaignSaveFields, "currentDate" | "seasonStartDate" | "winterDate"> {
  const year = payload.universe.seasonYear;
  const seasonStartDate = payload.seasonStartDate ?? `${year}-08-10`;
  const winterRound = payload.winterRound ?? 0;
  const rounds = payload.rounds ?? [];
  const winterIndex = Math.max(0, rounds.indexOf(winterRound));
  const winterDate =
    payload.winterDate ??
    (() => {
      const d = new Date(`${seasonStartDate}T12:00:00.000Z`);
      d.setUTCDate(d.getUTCDate() + winterIndex * 7);
      return d.toISOString().slice(0, 10);
    })();
  const currentDate = payload.currentDate ?? seasonStartDate;
  return { currentDate, seasonStartDate, winterDate };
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
  const calendar = synthesizeCalendarFields(payload);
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
    ...calendar,
    ...(payload.managedClubId === undefined ? {} : { managedClubId: payload.managedClubId }),
    ...(payload.lineupByClubId === undefined
      ? {}
      : {
          lineupByClubId: Object.fromEntries(
            Object.entries(payload.lineupByClubId).map(([clubId, slots]) => [
              clubId,
              slots.map((slot) => ({ ...slot })),
            ]),
          ),
        }),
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
      : {
          marketEvents: payload.marketEvents.map((event) => ({
            ...event,
            ...(event.fromName === undefined ? {} : { fromName: event.fromName }),
            ...(event.toName === undefined ? {} : { toName: event.toName }),
          })),
        }),
    ...(payload.packId === undefined ? {} : { packId: payload.packId }),
    ...(payload.packName === undefined ? {} : { packName: payload.packName }),
    ...(payload.graphicsOverrides === undefined
      ? {}
      : {
          graphicsOverrides: payload.graphicsOverrides.map((entry) => ({
            ...entry,
            ...(entry.colors === undefined ? {} : { colors: { ...entry.colors } }),
            ...(entry.crest === undefined ? {} : { crest: { ...entry.crest } }),
            ...(entry.kits === undefined
              ? {}
              : {
                  kits: {
                    ...(entry.kits.home === undefined ? {} : { home: { ...entry.kits.home } }),
                    ...(entry.kits.away === undefined ? {} : { away: { ...entry.kits.away } }),
                  },
                }),
          })),
        }),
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
          currentDate: campaign.currentDate,
          seasonStartDate: campaign.seasonStartDate,
          winterDate: campaign.winterDate,
          ...(campaign.managedClubId === undefined
            ? {}
            : { managedClubId: campaign.managedClubId }),
          ...(campaign.lineupByClubId === undefined
            ? {}
            : { lineupByClubId: campaign.lineupByClubId }),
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
    currentDate: campaign.currentDate,
    seasonStartDate: campaign.seasonStartDate,
    winterDate: campaign.winterDate,
    ...(campaign.managedClubId === undefined ? {} : { managedClubId: campaign.managedClubId }),
    ...(campaign.lineupByClubId === undefined
      ? {}
      : {
          lineupByClubId: Object.fromEntries(
            Object.entries(campaign.lineupByClubId).map(([clubId, slots]) => [
              clubId,
              slots.map((slot) => ({ ...slot })),
            ]),
          ),
        }),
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

  // Backfill scheduledOn on older saves that only had round indexes.
  if (hydrated.fixtures.some((fixture) => !fixture.scheduledOn)) {
    assignRoundRobinDates(
      hydrated.fixtures,
      hydrated.universe.seasonYear,
      fields.rounds,
      fields.winterRound,
    );
  }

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
    currentDate: fields.currentDate,
    seasonStartDate: fields.seasonStartDate,
    winterDate: fields.winterDate,
    ...(hydrated.managedClubId === undefined ? {} : { managedClubId: hydrated.managedClubId }),
    ...(hydrated.lineupByClubId === undefined
      ? {}
      : {
          lineupByClubId: Object.fromEntries(
            Object.entries(hydrated.lineupByClubId).map(([clubId, slots]) => [
              clubId,
              slots.map((slot) => ({ ...slot })),
            ]),
          ),
        }),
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
