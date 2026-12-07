/// <reference lib="webworker" />
// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  rehydrateFootballPayload,
  runFootballSeason,
  selectStartingEleven,
  type FootballSavePayload,
  type SeasonResult,
} from "@stadion-engine/football";
import type { MarketEventView, SeasonView, WorkerRequest, WorkerResponse } from "./messages";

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
    ...(event.fee === undefined ? {} : { fee: event.fee }),
    ...(event.wage === undefined ? {} : { wage: event.wage }),
  }));
}

function seasonViewFromResult(result: SeasonResult, seed: number, teams: number): SeasonView {
  const nameById: Record<string, string> = {};
  for (const participant of result.universe.participants) {
    nameById[participant.id] = participant.name;
  }

  const clubs = result.universe.participants.map((participant) => {
    const lineup = selectStartingEleven(participant, result.universe.athletes).map((player) => {
      const athlete = result.universe.athletes[player.athleteId];
      return {
        athleteId: player.athleteId,
        name: athlete?.name ?? player.athleteId,
        position: player.position,
        currentAbility: athlete?.currentAbility ?? 0,
        form: player.form ?? 1,
        attributes: { ...(athlete?.attributes ?? player.attributes) },
      };
    });

    return {
      id: participant.id,
      name: participant.name,
      reputation: participant.reputation,
      strategyId: participant.defaultStrategyId ?? "balanced",
      lineup,
      balance: participant.finances.balance,
      transferBudget: participant.finances.transferBudget,
      wageBudget: participant.finances.wageBudget,
    };
  });

  const fixtures = result.fixtures.map((fixture) => {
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
    };
  });

  return {
    seed,
    teams,
    seasonYear: result.universe.seasonYear,
    standings: result.standings.map((row) => ({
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
    marketEvents: toMarketEventViews(result.marketEvents),
  };
}

function savePayloadFromResult(result: SeasonResult): FootballSavePayload {
  return {
    universe: result.universe,
    standings: result.standings,
    fixtures: result.fixtures,
    marketEvents: result.marketEvents.map((event) => ({ ...event })),
  };
}

function seasonViewFromPayload(
  payload: FootballSavePayload,
  seed: number,
  teams: number,
): { season: SeasonView; savePayload: FootballSavePayload } {
  const hydrated = rehydrateFootballPayload(payload);
  const result: SeasonResult = {
    universe: hydrated.universe,
    fixtures: hydrated.fixtures,
    standings: hydrated.standings,
    averageCurrentAbility: 0,
    marketEvents: hydrated.marketEvents ?? [],
  };
  return {
    season: seasonViewFromResult(result, seed, teams),
    savePayload: hydrated,
  };
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;
  try {
    if (message.type === "simulate") {
      const result = runFootballSeason({
        seed: message.seed,
        teams: message.teams,
        ...(message.strategyByClubId ? { strategyByClubId: message.strategyByClubId } : {}),
      });
      const season = seasonViewFromResult(result, message.seed, message.teams);
      const response: WorkerResponse = {
        type: "ok",
        season,
        savePayload: savePayloadFromResult(result),
      };
      self.postMessage(response);
      return;
    }

    if (message.type === "load") {
      const { season, savePayload } = seasonViewFromPayload(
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
