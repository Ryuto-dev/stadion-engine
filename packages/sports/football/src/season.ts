// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  applyFixtureResult,
  applyMatchdayRevenue,
  createEmptyStandings,
  createRng,
  formatStandingsTable as formatKernelStandingsTable,
  generateRoundRobinFixtures,
  groupFixturesByRound,
  paySquadWages,
  sortStandings,
  type Fixture,
  type StandingRow,
} from "@stadion-engine/kernel";
import { generateFootballUniverse, type FootballUniverse } from "./generate.js";
import { selectStartingEleven } from "./lineup.js";
import { runFootballTransferWindow, type MarketEvent } from "./market-ai.js";
import { applyMatchFatigue, developAthlete, recoverBetweenMatchdays } from "./progression.js";
import { createFootballSportPack } from "./sport-pack.js";
import { tacticsFromStrategyId } from "./tactics.js";

export interface SeasonResult {
  universe: FootballUniverse;
  fixtures: Fixture[];
  standings: StandingRow[];
  averageCurrentAbility: number;
  marketEvents: MarketEvent[];
}

export interface RunSeasonOptions {
  seed: number;
  teams?: number;
  seasonYear?: number;
  /** Optional per-club strategy overrides keyed by participant id. */
  strategyByClubId?: Readonly<Record<string, string>>;
}

function averageCa(universe: FootballUniverse): number {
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

/** Simulates one league season on an existing universe and ages the squad afterward. */
export function simulateFootballSeason(universe: FootballUniverse, seed: number): SeasonResult {
  const pack = createFootballSportPack();
  const seasonRng = createRng(seed);
  const marketEvents: MarketEvent[] = [];

  // Summer window before the campaign.
  marketEvents.push(...runFootballTransferWindow(universe, seasonRng, { maxTransfers: 10 }));

  const fixtures = generateRoundRobinFixtures({
    competitionId: universe.competition.id,
    participantIds: universe.competition.participantIds,
    legs: 2,
  });

  const standings = createEmptyStandings(universe.competition.participantIds);
  const byRound = groupFixturesByRound(fixtures);
  const rounds = [...byRound.keys()].sort((a, b) => a - b);
  const winterRound = rounds[Math.floor(rounds.length / 2)] ?? 0;

  for (const round of rounds) {
    if (round === winterRound) {
      marketEvents.push(...runFootballTransferWindow(universe, seasonRng, { maxTransfers: 6 }));
    }

    const roundFixtures = byRound.get(round) ?? [];

    for (const fixture of roundFixtures) {
      const homeId = fixture.participantIds[0];
      const awayId = fixture.participantIds[1];
      if (!homeId || !awayId) continue;

      const home = universe.participants.find((p) => p.id === homeId);
      const away = universe.participants.find((p) => p.id === awayId);
      if (!home || !away) continue;

      const sheet = {
        home: selectStartingEleven(home, universe.athletes),
        away: selectStartingEleven(away, universe.athletes),
        homeTactics: tacticsFromStrategyId(home.defaultStrategyId),
        awayTactics: tacticsFromStrategyId(away.defaultStrategyId),
      };

      const matchRng = createRng((seed ^ hashString(fixture.id) ^ (round * 7919)) >>> 0);
      const result = pack.matchEngine.simulate({ participants: [homeId, awayId], sheet }, matchRng);

      const outcome = {
        scores: result.scores,
        ...(result.winner === undefined ? {} : { winner: result.winner }),
      };
      fixture.result = outcome;
      applyFixtureResult(standings, fixture, outcome, pack.competitionRules.points);

      applyMatchdayRevenue(home, away);
      paySquadWages(home, universe.athletes);
      paySquadWages(away, universe.athletes);

      const homeStarters = new Set(sheet.home.map((p) => p.athleteId));
      const awayStarters = new Set(sheet.away.map((p) => p.athleteId));

      for (const athleteId of home.squad) {
        const athlete = universe.athletes[athleteId];
        if (!athlete) continue;
        universe.athletes[athleteId] = applyMatchFatigue(
          athlete,
          homeStarters.has(athlete.id),
          matchRng,
          { pressing: sheet.homeTactics?.pressing },
        );
      }
      for (const athleteId of away.squad) {
        const athlete = universe.athletes[athleteId];
        if (!athlete) continue;
        universe.athletes[athleteId] = applyMatchFatigue(
          athlete,
          awayStarters.has(athlete.id),
          matchRng,
          { pressing: sheet.awayTactics?.pressing },
        );
      }
    }

    for (const athleteId of Object.keys(universe.athletes)) {
      const athlete = universe.athletes[athleteId];
      if (!athlete) continue;
      universe.athletes[athleteId] = recoverBetweenMatchdays(athlete);
    }
  }

  const sorted = sortStandings({
    standings,
    tieBreakers: pack.competitionRules.tieBreakers,
    points: pack.competitionRules.points,
    fixtures,
  });

  const midpoint = (sorted.length - 1) / 2;
  for (let index = 0; index < sorted.length; index += 1) {
    const row = sorted[index];
    if (!row) continue;
    const participant = universe.participants.find((entry) => entry.id === row.participantId);
    if (!participant) continue;
    const delta = Math.round((midpoint - index) * 35);
    participant.reputation = Math.min(10_000, Math.max(1_000, participant.reputation + delta));
    // Prize money / budget reset stub for next campaign.
    participant.finances.transferBudget = Math.max(
      50_000,
      Math.round(participant.reputation * 25 + participant.finances.balance * 0.08),
    );
    participant.finances.wageBudget = Math.max(40_000, Math.round(participant.reputation * 12));
  }

  const nextYear = universe.seasonYear + 1;
  for (const athleteId of Object.keys(universe.athletes)) {
    const athlete = universe.athletes[athleteId];
    if (!athlete) continue;
    universe.athletes[athleteId] = developAthlete(athlete, nextYear, seasonRng);
  }
  universe.seasonYear = nextYear;

  return {
    universe,
    fixtures,
    standings: sorted,
    averageCurrentAbility: averageCa(universe),
    marketEvents,
  };
}

export function runFootballSeason(options: RunSeasonOptions): SeasonResult {
  const teams = options.teams ?? 20;
  const seasonYear = options.seasonYear ?? 2026;
  const rng = createRng(options.seed);
  const universe = generateFootballUniverse(rng, { teamCount: teams, seasonYear });
  if (options.strategyByClubId) {
    for (const participant of universe.participants) {
      const strategy = options.strategyByClubId[participant.id];
      if (strategy) participant.defaultStrategyId = strategy;
    }
  }
  return simulateFootballSeason(universe, (options.seed + 17) >>> 0);
}

export interface MultiSeasonReport {
  seasons: number;
  finalStandings: StandingRow[];
  /** Full last-season snapshot (for saves / inspection). */
  lastSeason: SeasonResult;
  averageCurrentAbilitySeries: number[];
  championIds: string[];
  elapsedMs: number;
  nameById: Record<string, string>;
  marketEventCount: number;
}

/** Runs consecutive seasons on one universe (aging carries over). */
export function runFootballSeasons(options: {
  seed: number;
  teams?: number;
  seasons: number;
  seasonYear?: number;
}): MultiSeasonReport {
  const started = Date.now();
  const teams = options.teams ?? 20;
  const seasonYear = options.seasonYear ?? 2026;
  const rng = createRng(options.seed);
  const universe = generateFootballUniverse(rng, { teamCount: teams, seasonYear });

  const averageCurrentAbilitySeries: number[] = [];
  const championIds: string[] = [];
  let marketEventCount = 0;
  let last: SeasonResult | undefined;

  for (let i = 0; i < options.seasons; i += 1) {
    last = simulateFootballSeason(universe, (options.seed + (i + 1) * 1_000_003) >>> 0);
    averageCurrentAbilitySeries.push(last.averageCurrentAbility);
    marketEventCount += last.marketEvents.length;
    const champion = last.standings[0]?.participantId;
    if (champion) championIds.push(champion);
  }

  if (!last) {
    throw new Error("seasons must be >= 1");
  }

  const nameById: Record<string, string> = {};
  for (const participant of universe.participants) {
    nameById[participant.id] = participant.name;
  }

  return {
    seasons: options.seasons,
    finalStandings: last.standings,
    lastSeason: last,
    averageCurrentAbilitySeries,
    championIds,
    elapsedMs: Date.now() - started,
    nameById,
    marketEventCount,
  };
}

export function formatStandingsTable(
  standings: readonly StandingRow[],
  nameById: Readonly<Record<string, string>>,
): string {
  return formatKernelStandingsTable(standings, nameById, {
    scoreForLabel: "GF",
    scoreAgainstLabel: "GA",
    scoreDiffLabel: "GD",
  });
}
