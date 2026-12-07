// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  applyFixtureResult,
  createEmptyStandings,
  createRng,
  formatStandingsTable,
  generateRoundRobinFixtures,
  groupFixturesByRound,
  sortStandings,
  type Fixture,
  type StandingRow,
} from "@stadion-engine/kernel";
import { generateBasketballUniverse, type BasketballUniverse } from "./generate.js";
import { selectStartingFive } from "./lineup.js";
import { createBasketballSportPack } from "./sport-pack.js";

export interface SeasonResult {
  universe: BasketballUniverse;
  fixtures: Fixture[];
  standings: StandingRow[];
  averageCurrentAbility: number;
  overtimeGames: number;
}

export interface RunSeasonOptions {
  seed: number;
  teams?: number;
  seasonYear?: number;
}

function averageCa(universe: BasketballUniverse): number {
  const athletes = Object.values(universe.athletes);
  if (athletes.length === 0) return 0;
  return athletes.reduce((sum, athlete) => sum + athlete.currentAbility, 0) / athletes.length;
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function simulateBasketballSeason(universe: BasketballUniverse, seed: number): SeasonResult {
  const pack = createBasketballSportPack();
  const fixtures = generateRoundRobinFixtures({
    competitionId: universe.competition.id,
    participantIds: universe.competition.participantIds,
    legs: 2,
  });
  const standings = createEmptyStandings(universe.competition.participantIds);
  const byRound = groupFixturesByRound(fixtures);
  const rounds = [...byRound.keys()].sort((a, b) => a - b);
  let overtimeGames = 0;

  for (const round of rounds) {
    for (const fixture of byRound.get(round) ?? []) {
      const homeId = fixture.participantIds[0];
      const awayId = fixture.participantIds[1];
      if (!homeId || !awayId) continue;

      const home = universe.participants.find((participant) => participant.id === homeId);
      const away = universe.participants.find((participant) => participant.id === awayId);
      if (!home || !away) continue;

      const sheet = {
        home: selectStartingFive(home, universe.athletes),
        away: selectStartingFive(away, universe.athletes),
      };

      const matchRng = createRng((seed ^ hashString(fixture.id) ^ (round * 7919)) >>> 0);
      const result = pack.matchEngine.simulate({ participants: [homeId, awayId], sheet }, matchRng);
      if (result.overtimePeriods > 0) overtimeGames += 1;

      const outcome = {
        scores: result.scores,
        ...(result.winner === undefined ? {} : { winner: result.winner }),
      };
      fixture.result = outcome;
      applyFixtureResult(standings, fixture, outcome, pack.competitionRules.points);
    }
  }

  const sorted = sortStandings({
    standings,
    tieBreakers: pack.competitionRules.tieBreakers,
    points: pack.competitionRules.points,
    fixtures,
  });

  return {
    universe,
    fixtures,
    standings: sorted,
    averageCurrentAbility: averageCa(universe),
    overtimeGames,
  };
}

export function runBasketballSeason(options: RunSeasonOptions): SeasonResult {
  const teams = options.teams ?? 10;
  const seasonYear = options.seasonYear ?? 2026;
  const rng = createRng(options.seed);
  const universe = generateBasketballUniverse(rng, { teamCount: teams, seasonYear });
  return simulateBasketballSeason(universe, options.seed);
}

export function formatBasketballStandingsTable(
  standings: readonly StandingRow[],
  nameById: Readonly<Record<string, string>>,
): string {
  return formatStandingsTable(standings, nameById, {
    scoreForLabel: "PF",
    scoreAgainstLabel: "PA",
    scoreDiffLabel: "PD",
  });
}
