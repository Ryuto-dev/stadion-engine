/// <reference lib="webworker" />
// SPDX-License-Identifier: AGPL-3.0-or-later
import { runFootballSeason, selectStartingEleven } from "@stadion-engine/football";
import type { SeasonView, WorkerRequest, WorkerResponse } from "./messages";

function buildSeasonView(
  seed: number,
  teams: number,
  strategyByClubId?: Record<string, string>,
): SeasonView {
  const result = runFootballSeason({
    seed,
    teams,
    ...(strategyByClubId ? { strategyByClubId } : {}),
  });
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
  };
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;
  try {
    if (message.type !== "simulate") {
      throw new Error(`unknown worker message: ${(message as { type: string }).type}`);
    }
    const season = buildSeasonView(message.seed, message.teams, message.strategyByClubId);
    const response: WorkerResponse = { type: "ok", season };
    self.postMessage(response);
  } catch (error) {
    const response: WorkerResponse = {
      type: "error",
      message: error instanceof Error ? error.message : String(error),
    };
    self.postMessage(response);
  }
};

export {};
