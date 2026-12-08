/// <reference lib="webworker" />
// SPDX-License-Identifier: AGPL-3.0-or-later
import type { DataPackGraphicsEntry } from "@stadion-engine/data";
import {
  advanceFootballDay,
  advanceFootballDays,
  advanceFootballMatchday,
  advanceFootballMatchdays,
  advanceToManagedMatchday,
  buyFootballAthlete,
  createFootballCampaign,
  createFootballCampaignFromDataPack,
  createFootballSportPack,
  footballCampaignFromSavePayload,
  footballCampaignSnapshot,
  footballSavePayloadFromCampaign,
  isFootballTransferWindowOpen,
  manualFootballTransferFee,
  playFootballCampaignToEnd,
  playFootballCampaignToEndByDay,
  preferredSlotsFromAutoXi,
  rehydrateFootballPayload,
  resolveStartingEleven,
  sellFootballAthlete,
  setFootballClubLineup,
  type FootballCampaign,
  type FootballLineupSlot,
  type FootballPosition,
  type FootballSavePayload,
  type SeasonResult,
} from "@stadion-engine/football";
import { resolveClubGraphics, type ClubGraphicsOverride } from "@stadion-engine/graphics";
import { sortStandings, type StandingRow } from "@stadion-engine/kernel";
import type {
  ClubGraphicsView,
  ClubView,
  MarketEventView,
  SeasonView,
  WorkerRequest,
  WorkerResponse,
} from "./messages";

let activeCampaign: FootballCampaign | null = null;
let activePackMeta: { id: string; name: string } | null = null;
let activeGraphicsOverrides: ReadonlyMap<string, ClubGraphicsOverride> = new Map();

function packGraphicsToOverrides(
  entries: readonly DataPackGraphicsEntry[] | undefined,
): Map<string, ClubGraphicsOverride> {
  const map = new Map<string, ClubGraphicsOverride>();
  for (const entry of entries ?? []) {
    const override: ClubGraphicsOverride = { teamId: entry.teamId };
    if (entry.colors) override.colors = entry.colors;
    if (entry.crest?.kind === "svg" && entry.crest.markup) {
      override.crest = { kind: "svg", markup: entry.crest.markup };
    } else if (entry.crest?.kind === "image" && entry.crest.src) {
      override.crest = { kind: "image", src: entry.crest.src };
    }
    if (entry.kits) override.kits = entry.kits;
    map.set(entry.teamId, override);
  }
  return map;
}

function assertManagedClubAction(campaign: FootballCampaign, clubId: string): void {
  if (campaign.managedClubId && clubId !== campaign.managedClubId) {
    throw new Error("Manager mode only allows actions on your club");
  }
}

function clubGraphicsView(teamId: string, name: string): ClubGraphicsView {
  const resolved = resolveClubGraphics(
    { id: teamId, name },
    activeGraphicsOverrides.get(teamId) ?? null,
  );
  return {
    primary: resolved.colors.primary,
    secondary: resolved.colors.secondary,
    accent: resolved.colors.accent,
    crest:
      resolved.crest.kind === "image"
        ? { kind: "image", src: resolved.crest.src }
        : { kind: "svg", markup: resolved.crest.markup },
    homeKitMarkup: resolved.kits.home.markup,
    awayKitMarkup: resolved.kits.away.markup,
  };
}

function toMarketEventViews(
  events: SeasonResult["marketEvents"] | FootballSavePayload["marketEvents"],
): MarketEventView[] {
  return (events ?? []).map((event) => ({
    kind: event.kind,
    athleteId: event.athleteId,
    athleteName: event.athleteName,
    detail: event.detail,
    ...(event.fromId === undefined ? {} : { fromId: event.fromId }),
    ...(event.toId === undefined ? {} : { toId: event.toId }),
    ...(event.fromName === undefined ? {} : { fromName: event.fromName }),
    ...(event.toName === undefined ? {} : { toName: event.toName }),
    ...(event.fee === undefined ? {} : { fee: event.fee }),
    ...(event.wage === undefined ? {} : { wage: event.wage }),
  }));
}

function displayStandings(campaign: FootballCampaign): StandingRow[] {
  if (campaign.phase === "ended") {
    return campaign.standings;
  }
  const pack = createFootballSportPack();
  return sortStandings({
    standings: campaign.standings.map((row) => ({ ...row })),
    tieBreakers: pack.competitionRules.tieBreakers,
    points: pack.competitionRules.points,
    fixtures: campaign.fixtures,
  });
}

function lastPlayedRound(fixtures: FootballCampaign["fixtures"]): number {
  let max = 0;
  for (const fixture of fixtures) {
    if (fixture.result && fixture.round > max) max = fixture.round;
  }
  return max;
}

function seasonViewFromCampaign(campaign: FootballCampaign): SeasonView {
  const snapshot = footballCampaignSnapshot(campaign);
  const standings = displayStandings(campaign);
  const nameById: Record<string, string> = {};
  for (const participant of campaign.universe.participants) {
    nameById[participant.id] = participant.name;
  }

  const seasonYear = campaign.universe.seasonYear;
  const clubs = campaign.universe.participants.map((participant) => {
    const savedSlots = campaign.lineupByClubId?.[participant.id];
    const hasCustomLineup = Boolean(savedSlots && savedSlots.length === 11);
    const preferredLineup = (
      hasCustomLineup
        ? savedSlots!
        : preferredSlotsFromAutoXi(participant, campaign.universe.athletes)
    ).map((slot) => ({ athleteId: slot.athleteId, position: slot.position }));

    const lineup = resolveStartingEleven(participant, campaign.universe.athletes, savedSlots).map(
      (player) => {
        const athlete = campaign.universe.athletes[player.athleteId];
        return {
          athleteId: player.athleteId,
          name: athlete?.name ?? player.athleteId,
          position: player.position,
          currentAbility: athlete?.currentAbility ?? 0,
          form: player.form ?? 1,
          attributes: { ...(athlete?.attributes ?? player.attributes) },
        };
      },
    );

    const squad = participant.squad.map((athleteId) => {
      const athlete = campaign.universe.athletes[athleteId];
      return {
        athleteId,
        name: athlete?.name ?? athleteId,
        position: athlete?.positions[0] ?? "mf",
        currentAbility: athlete?.currentAbility ?? 0,
        marketValue: athlete ? manualFootballTransferFee(athlete, seasonYear) : 0,
      };
    });

    return {
      id: participant.id,
      name: participant.name,
      reputation: participant.reputation,
      strategyId: participant.defaultStrategyId ?? "balanced",
      lineup,
      preferredLineup,
      hasCustomLineup,
      squad,
      balance: participant.finances.balance,
      transferBudget: participant.finances.transferBudget,
      wageBudget: participant.finances.wageBudget,
      graphics: clubGraphicsView(participant.id, participant.name),
    } satisfies ClubView;
  });

  const fixtures = campaign.fixtures.map((fixture) => {
    const homeId = fixture.participantIds[0] ?? "";
    const awayId = fixture.participantIds[1] ?? "";
    return {
      id: fixture.id,
      round: fixture.round,
      homeId,
      awayId,
      homeName: nameById[homeId] ?? homeId,
      awayName: nameById[awayId] ?? awayId,
      homeScore: fixture.result?.scores[homeId] ?? null,
      awayScore: fixture.result?.scores[awayId] ?? null,
      ...(fixture.scheduledOn === undefined ? {} : { scheduledOn: fixture.scheduledOn }),
    };
  });

  return {
    seed: campaign.seed,
    teams: campaign.teams,
    seasonYear,
    standings: standings.map((row) => ({
      participantId: row.participantId,
      name: nameById[row.participantId] ?? row.participantId,
      played: row.played,
      won: row.won,
      drawn: row.drawn,
      lost: row.lost,
      scoreFor: row.scoreFor,
      scoreAgainst: row.scoreAgainst,
      points: row.points,
    })),
    clubs,
    fixtures,
    marketEvents: toMarketEventViews(snapshot.marketEvents),
    phase: campaign.phase,
    nextRound: campaign.nextRound,
    totalRounds: campaign.totalRounds,
    lastPlayedRound: lastPlayedRound(campaign.fixtures),
    currentDate: campaign.currentDate,
    seasonStartDate: campaign.seasonStartDate,
    winterDate: campaign.winterDate,
    transferWindowOpen: isFootballTransferWindowOpen(campaign),
    ...(activePackMeta ? { packId: activePackMeta.id, packName: activePackMeta.name } : {}),
    ...(campaign.managedClubId === undefined ? {} : { managedClubId: campaign.managedClubId }),
  };
}

function graphicsOverridesForSave(): FootballSavePayload["graphicsOverrides"] {
  if (activeGraphicsOverrides.size === 0) return undefined;
  return [...activeGraphicsOverrides.values()].map((entry) => ({
    teamId: entry.teamId,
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
  }));
}

function restoreGraphicsFromSave(payload: FootballSavePayload): void {
  activePackMeta =
    payload.packId && payload.packName ? { id: payload.packId, name: payload.packName } : null;
  const map = new Map<string, ClubGraphicsOverride>();
  for (const entry of payload.graphicsOverrides ?? []) {
    const override: ClubGraphicsOverride = { teamId: entry.teamId };
    if (entry.colors) override.colors = entry.colors;
    if (entry.crest?.kind === "svg" && entry.crest.markup) {
      override.crest = { kind: "svg", markup: entry.crest.markup };
    } else if (entry.crest?.kind === "image" && entry.crest.src) {
      override.crest = { kind: "image", src: entry.crest.src };
    }
    if (entry.kits) {
      override.kits = entry.kits as ClubGraphicsOverride["kits"];
    }
    map.set(entry.teamId, override);
  }
  activeGraphicsOverrides = map;
}

function respondCampaign(campaign: FootballCampaign): WorkerResponse {
  activeCampaign = campaign;
  const base = footballSavePayloadFromCampaign(campaign);
  const graphicsOverrides = graphicsOverridesForSave();
  const savePayload: FootballSavePayload = {
    ...base,
    ...(activePackMeta ? { packId: activePackMeta.id, packName: activePackMeta.name } : {}),
    ...(graphicsOverrides === undefined ? {} : { graphicsOverrides }),
  };
  return {
    type: "ok",
    season: seasonViewFromCampaign(campaign),
    savePayload,
  };
}

function seasonViewFromEndedPayload(
  payload: FootballSavePayload,
  seed: number,
  teams: number,
): { season: SeasonView; savePayload: FootballSavePayload } {
  const hydrated = rehydrateFootballPayload(payload);
  const nameById: Record<string, string> = {};
  for (const participant of hydrated.universe.participants) {
    nameById[participant.id] = participant.name;
  }

  const seasonYear = hydrated.universe.seasonYear;
  const clubs = hydrated.universe.participants.map((participant) => {
    const savedSlots = hydrated.lineupByClubId?.[participant.id];
    const hasCustomLineup = Boolean(savedSlots && savedSlots.length === 11);
    const preferredLineup = (
      hasCustomLineup
        ? savedSlots!
        : preferredSlotsFromAutoXi(participant, hydrated.universe.athletes)
    ).map((slot) => ({ athleteId: slot.athleteId, position: slot.position }));

    const lineup = resolveStartingEleven(participant, hydrated.universe.athletes, savedSlots).map(
      (player) => {
        const athlete = hydrated.universe.athletes[player.athleteId];
        return {
          athleteId: player.athleteId,
          name: athlete?.name ?? player.athleteId,
          position: player.position,
          currentAbility: athlete?.currentAbility ?? 0,
          form: player.form ?? 1,
          attributes: { ...(athlete?.attributes ?? player.attributes) },
        };
      },
    );

    const squad = participant.squad.map((athleteId) => {
      const athlete = hydrated.universe.athletes[athleteId];
      return {
        athleteId,
        name: athlete?.name ?? athleteId,
        position: athlete?.positions[0] ?? "mf",
        currentAbility: athlete?.currentAbility ?? 0,
        marketValue: athlete ? manualFootballTransferFee(athlete, seasonYear) : 0,
      };
    });

    return {
      id: participant.id,
      name: participant.name,
      reputation: participant.reputation,
      strategyId: participant.defaultStrategyId ?? "balanced",
      lineup,
      preferredLineup,
      hasCustomLineup,
      squad,
      balance: participant.finances.balance,
      transferBudget: participant.finances.transferBudget,
      wageBudget: participant.finances.wageBudget,
      graphics: clubGraphicsView(participant.id, participant.name),
    } satisfies ClubView;
  });

  const fixtures = hydrated.fixtures.map((fixture) => {
    const homeId = fixture.participantIds[0] ?? "";
    const awayId = fixture.participantIds[1] ?? "";
    return {
      id: fixture.id,
      round: fixture.round,
      homeId,
      awayId,
      homeName: nameById[homeId] ?? homeId,
      awayName: nameById[awayId] ?? awayId,
      homeScore: fixture.result?.scores[homeId] ?? null,
      awayScore: fixture.result?.scores[awayId] ?? null,
      ...(fixture.scheduledOn === undefined ? {} : { scheduledOn: fixture.scheduledOn }),
    };
  });

  const totalRounds = Math.max(...hydrated.fixtures.map((fixture) => fixture.round), 0);
  const year = hydrated.universe.seasonYear;
  const seasonStartDate = hydrated.seasonStartDate ?? `${year}-08-10`;
  const currentDate = hydrated.currentDate ?? seasonStartDate;
  const winterDate = hydrated.winterDate ?? seasonStartDate;

  return {
    season: {
      seed,
      teams,
      seasonYear: year,
      standings: hydrated.standings.map((row) => ({
        participantId: row.participantId,
        name: nameById[row.participantId] ?? row.participantId,
        played: row.played,
        won: row.won,
        drawn: row.drawn,
        lost: row.lost,
        scoreFor: row.scoreFor,
        scoreAgainst: row.scoreAgainst,
        points: row.points,
      })),
      clubs,
      fixtures,
      marketEvents: toMarketEventViews(hydrated.marketEvents),
      phase: "ended",
      nextRound: totalRounds + 1,
      totalRounds,
      lastPlayedRound: lastPlayedRound(hydrated.fixtures),
      currentDate,
      seasonStartDate,
      winterDate,
      transferWindowOpen: false,
      ...(hydrated.managedClubId === undefined ? {} : { managedClubId: hydrated.managedClubId }),
      ...(hydrated.packId === undefined ? {} : { packId: hydrated.packId }),
      ...(hydrated.packName === undefined ? {} : { packName: hydrated.packName }),
    },
    savePayload: {
      ...hydrated,
      phase: hydrated.phase ?? "ended",
    },
  };
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;
  try {
    if (message.type === "startCampaign") {
      if (message.pack) {
        if (message.pack.manifest.sport !== "football") {
          throw new Error(
            `Desktop observer supports football packs only (got "${message.pack.manifest.sport}")`,
          );
        }
        activePackMeta = {
          id: message.pack.manifest.id,
          name: message.pack.manifest.name,
        };
        activeGraphicsOverrides = packGraphicsToOverrides(message.pack.graphics);
        const campaign = createFootballCampaignFromDataPack(message.pack, {
          seed: message.seed,
          ...(message.strategyByClubId ? { strategyByClubId: message.strategyByClubId } : {}),
          ...(message.managedClubId === undefined ? {} : { managedClubId: message.managedClubId }),
        });
        self.postMessage(respondCampaign(campaign));
        return;
      }

      activePackMeta = null;
      activeGraphicsOverrides = new Map();
      const campaign = createFootballCampaign({
        seed: message.seed,
        teams: message.teams,
        ...(message.strategyByClubId ? { strategyByClubId: message.strategyByClubId } : {}),
        ...(message.managedClubId === undefined ? {} : { managedClubId: message.managedClubId }),
      });
      self.postMessage(respondCampaign(campaign));
      return;
    }

    if (message.type === "advanceDay") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      advanceFootballDay(activeCampaign);
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "advanceDays") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      if (message.count >= activeCampaign.totalRounds * 7 + 14) {
        playFootballCampaignToEndByDay(activeCampaign);
      } else {
        advanceFootballDays(activeCampaign, message.count);
      }
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "advanceMatchday") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      advanceFootballMatchday(activeCampaign);
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "advanceMatchdays") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      if (message.count >= activeCampaign.totalRounds * 2) {
        playFootballCampaignToEnd(activeCampaign);
      } else {
        advanceFootballMatchdays(activeCampaign, message.count);
      }
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "setClubTactics") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      assertManagedClubAction(activeCampaign, message.clubId);
      const club = activeCampaign.universe.participants.find(
        (participant) => participant.id === message.clubId,
      );
      if (!club) {
        throw new Error(`Club not found: ${message.clubId}`);
      }
      club.defaultStrategyId = message.strategyId;
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "setClubLineup") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      assertManagedClubAction(activeCampaign, message.clubId);
      const slots: FootballLineupSlot[] = message.slots.map((slot) => ({
        athleteId: slot.athleteId,
        position: slot.position as FootballPosition,
      }));
      const result = setFootballClubLineup(activeCampaign, message.clubId, slots);
      if (!result.ok) {
        throw new Error(result.reason);
      }
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "advanceToManagedMatchday") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      advanceToManagedMatchday(activeCampaign);
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "buyAthlete") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      assertManagedClubAction(activeCampaign, message.buyerId);
      const result = buyFootballAthlete(activeCampaign, {
        buyerId: message.buyerId,
        athleteId: message.athleteId,
      });
      if (!result.ok) {
        throw new Error(result.reason);
      }
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "sellAthlete") {
      if (!activeCampaign) {
        throw new Error("No active campaign — start or load one first");
      }
      assertManagedClubAction(activeCampaign, message.sellerId);
      const result = sellFootballAthlete(activeCampaign, {
        sellerId: message.sellerId,
        athleteId: message.athleteId,
      });
      if (!result.ok) {
        throw new Error(result.reason);
      }
      self.postMessage(respondCampaign(activeCampaign));
      return;
    }

    if (message.type === "simulate") {
      activePackMeta = null;
      activeGraphicsOverrides = new Map();
      const campaign = createFootballCampaign({
        seed: message.seed,
        teams: message.teams,
        ...(message.strategyByClubId ? { strategyByClubId: message.strategyByClubId } : {}),
      });
      playFootballCampaignToEnd(campaign);
      self.postMessage(respondCampaign(campaign));
      return;
    }

    if (message.type === "load") {
      restoreGraphicsFromSave(message.payload);
      const resumed = footballCampaignFromSavePayload(message.payload, message.seed);
      if (resumed) {
        self.postMessage(respondCampaign(resumed));
        return;
      }
      activeCampaign = null;
      const { season, savePayload } = seasonViewFromEndedPayload(
        message.payload,
        message.seed,
        message.teams,
      );
      const response: WorkerResponse = { type: "ok", season, savePayload };
      self.postMessage(response);
      return;
    }

    throw new Error(`unknown worker message: ${(message as { type: string }).type}`);
  } catch (error) {
    const response: WorkerResponse = {
      type: "error",
      message: error instanceof Error ? error.message : String(error),
    };
    self.postMessage(response);
  }
};

export {};
