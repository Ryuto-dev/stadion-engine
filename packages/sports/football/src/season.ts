// SPDX-License-Identifier: AGPL-3.0-or-later
import type { DataPackV1 } from "@stadion-engine/data";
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
import { addDaysIso, assignRoundRobinDates, lastScheduledDate } from "./dates.js";
import { footballUniverseFromDataPack } from "./from-datapack.js";
import { generateFootballUniverse, type FootballUniverse } from "./generate.js";
import { computeMatchOccasion } from "./hidden.js";
import {
  resolveStartingEleven,
  type FootballLineupSlot,
  validateFootballLineup,
} from "./lineup.js";
import { runFootballTransferWindow, type MarketEvent } from "./market-ai.js";
import {
  applyMatchFatigue,
  developAthlete,
  recoverBetweenMatchdays,
  recoverDaily,
} from "./progression.js";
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
  /** When set, campaign is human-managed for this club. */
  managedClubId?: string;
}

/** Mid-season / observer campaign — advance by calendar day (or matchday shortcut). */
export type CampaignPhase = "playing" | "ended";

export interface FootballCampaign {
  universe: FootballUniverse;
  fixtures: Fixture[];
  standings: StandingRow[];
  marketEvents: MarketEvent[];
  /** User-facing campaign seed (options.seed). */
  seed: number;
  /** Internal season RNG seed (options.seed + 17). */
  seasonSeed: number;
  teams: number;
  /** Next round number to play (from fixture schedule). */
  nextRound: number;
  totalRounds: number;
  winterRound: number;
  winterDone: boolean;
  phase: CampaignPhase;
  /** Mulberry32 state for the season RNG (windows + end-of-season aging). */
  rngState: number;
  rounds: number[];
  /** ISO calendar date the campaign clock is on (YYYY-MM-DD). */
  currentDate: string;
  /** First matchday date / season kickoff (YYYY-MM-DD). */
  seasonStartDate: string;
  /** ISO date when the winter transfer window runs. */
  winterDate: string;
  /** Human-managed club id (manager mode). */
  managedClubId?: string;
  /** Preferred XI slots keyed by club id (manager / future AI overrides). */
  lineupByClubId?: Record<string, FootballLineupSlot[]>;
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

function sortedStandings(standings: StandingRow[], fixtures: Fixture[]): StandingRow[] {
  const pack = createFootballSportPack();
  return sortStandings({
    standings,
    tieBreakers: pack.competitionRules.tieBreakers,
    points: pack.competitionRules.points,
    fixtures,
  });
}

function campaignToSeasonResult(campaign: FootballCampaign): SeasonResult {
  return {
    universe: campaign.universe,
    fixtures: campaign.fixtures,
    standings: sortedStandings(campaign.standings, campaign.fixtures),
    averageCurrentAbility: averageCa(campaign.universe),
    marketEvents: campaign.marketEvents,
  };
}

function simulateFixture(campaign: FootballCampaign, fixture: Fixture): void {
  if (fixture.result) return;

  const pack = createFootballSportPack();
  const { universe, standings, seasonSeed } = campaign;
  const homeId = fixture.participantIds[0];
  const awayId = fixture.participantIds[1];
  if (!homeId || !awayId) return;

  const home = universe.participants.find((p) => p.id === homeId);
  const away = universe.participants.find((p) => p.id === awayId);
  if (!home || !away) return;

  const sorted = sortedStandings(standings, campaign.fixtures);
  const homeRank = sorted.findIndex((row) => row.participantId === homeId) + 1 || undefined;
  const awayRank = sorted.findIndex((row) => row.participantId === awayId) + 1 || undefined;
  const occasion = computeMatchOccasion({
    homeReputation: home.reputation,
    awayReputation: away.reputation,
    ...(homeRank ? { homeRank } : {}),
    ...(awayRank ? { awayRank } : {}),
    teamCount: universe.participants.length,
  });

  const sheet = {
    home: resolveStartingEleven(home, universe.athletes, campaign.lineupByClubId?.[homeId]),
    away: resolveStartingEleven(away, universe.athletes, campaign.lineupByClubId?.[awayId]),
    homeTactics: tacticsFromStrategyId(home.defaultStrategyId),
    awayTactics: tacticsFromStrategyId(away.defaultStrategyId),
    occasion,
  };

  const matchRng = createRng((seasonSeed ^ hashString(fixture.id) ^ (fixture.round * 7919)) >>> 0);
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

function simulateRound(campaign: FootballCampaign, round: number): void {
  const { universe, fixtures } = campaign;
  const byRound = groupFixturesByRound(fixtures);
  const roundFixtures = byRound.get(round) ?? [];

  for (const fixture of roundFixtures) {
    simulateFixture(campaign, fixture);
  }

  for (const athleteId of Object.keys(universe.athletes)) {
    const athlete = universe.athletes[athleteId];
    if (!athlete) continue;
    universe.athletes[athleteId] = recoverBetweenMatchdays(athlete);
  }
}

function syncNextRoundFromResults(campaign: FootballCampaign): void {
  for (const round of campaign.rounds) {
    const fixtures = campaign.fixtures.filter((fixture) => fixture.round === round);
    const allPlayed = fixtures.length > 0 && fixtures.every((fixture) => fixture.result);
    if (!allPlayed) {
      campaign.nextRound = round;
      return;
    }
  }
  const last = campaign.rounds[campaign.rounds.length - 1];
  campaign.nextRound = (last ?? 0) + 1;
}

function applyDailyRecovery(campaign: FootballCampaign): void {
  for (const athleteId of Object.keys(campaign.universe.athletes)) {
    const athlete = campaign.universe.athletes[athleteId];
    if (!athlete) continue;
    campaign.universe.athletes[athleteId] = recoverDaily(athlete);
  }
}

/** End-of-season reputation, budgets, aging. Idempotent only when phase is playing and rounds done. */
export function finishFootballSeason(campaign: FootballCampaign): FootballCampaign {
  if (campaign.phase === "ended") return campaign;

  const pack = createFootballSportPack();
  const sorted = sortStandings({
    standings: campaign.standings,
    tieBreakers: pack.competitionRules.tieBreakers,
    points: pack.competitionRules.points,
    fixtures: campaign.fixtures,
  });
  campaign.standings = sorted;

  const midpoint = (sorted.length - 1) / 2;
  for (let index = 0; index < sorted.length; index += 1) {
    const row = sorted[index];
    if (!row) continue;
    const participant = campaign.universe.participants.find(
      (entry) => entry.id === row.participantId,
    );
    if (!participant) continue;
    const delta = Math.round((midpoint - index) * 35);
    participant.reputation = Math.min(10_000, Math.max(1_000, participant.reputation + delta));
    participant.finances.transferBudget = Math.max(
      50_000,
      Math.round(participant.reputation * 25 + participant.finances.balance * 0.08),
    );
    participant.finances.wageBudget = Math.max(40_000, Math.round(participant.reputation * 12));
  }

  const seasonRng = createRng(campaign.rngState);
  const nextYear = campaign.universe.seasonYear + 1;
  for (const athleteId of Object.keys(campaign.universe.athletes)) {
    const athlete = campaign.universe.athletes[athleteId];
    if (!athlete) continue;
    campaign.universe.athletes[athleteId] = developAthlete(athlete, nextYear, seasonRng);
  }
  campaign.universe.seasonYear = nextYear;
  campaign.rngState = seasonRng.state();
  campaign.phase = "ended";
  return campaign;
}

/**
 * Creates a pausable campaign: summer window done, fixtures scheduled, round 1 ready.
 */
export function createFootballCampaignFromUniverse(
  universe: FootballUniverse,
  seasonSeed: number,
  options: { seed: number; teams: number; managedClubId?: string },
): FootballCampaign {
  const seasonRng = createRng(seasonSeed);
  const marketEvents: MarketEvent[] = [
    ...runFootballTransferWindow(universe, seasonRng, { maxTransfers: 10 }),
  ];

  const fixtures = generateRoundRobinFixtures({
    competitionId: universe.competition.id,
    participantIds: universe.competition.participantIds,
    legs: 2,
  });

  const standings = createEmptyStandings(universe.competition.participantIds);
  const byRound = groupFixturesByRound(fixtures);
  const rounds = [...byRound.keys()].sort((a, b) => a - b);
  const winterRound = rounds[Math.floor(rounds.length / 2)] ?? 0;
  const nextRound = rounds[0] ?? 1;
  const { seasonStartDate, winterDate } = assignRoundRobinDates(
    fixtures,
    universe.seasonYear,
    rounds,
    winterRound,
  );

  const managedClubId = options.managedClubId;
  if (managedClubId && !universe.participants.some((p) => p.id === managedClubId)) {
    throw new Error(`managedClubId "${managedClubId}" is not in the universe`);
  }

  return {
    universe,
    fixtures,
    standings,
    marketEvents,
    seed: options.seed,
    seasonSeed,
    teams: options.teams,
    nextRound,
    totalRounds: rounds.length,
    winterRound,
    winterDone: false,
    phase: rounds.length === 0 ? "ended" : "playing",
    rngState: seasonRng.state(),
    rounds,
    currentDate: seasonStartDate,
    seasonStartDate,
    winterDate,
    ...(managedClubId === undefined ? {} : { managedClubId }),
    lineupByClubId: {},
  };
}

function applyStrategyOverrides(
  universe: FootballUniverse,
  strategyByClubId?: Readonly<Record<string, string>>,
): void {
  if (!strategyByClubId) return;
  for (const participant of universe.participants) {
    const strategy = strategyByClubId[participant.id];
    if (strategy) participant.defaultStrategyId = strategy;
  }
}

export function createFootballCampaign(options: RunSeasonOptions): FootballCampaign {
  const teams = options.teams ?? 20;
  const seasonYear = options.seasonYear ?? 2026;
  const rng = createRng(options.seed);
  const universe = generateFootballUniverse(rng, { teamCount: teams, seasonYear });
  applyStrategyOverrides(universe, options.strategyByClubId);
  const seasonSeed = (options.seed + 17) >>> 0;
  return createFootballCampaignFromUniverse(universe, seasonSeed, {
    seed: options.seed,
    teams,
    ...(options.managedClubId === undefined ? {} : { managedClubId: options.managedClubId }),
  });
}

/** Starts a campaign from a validated football Data Pack (observer or manager). */
export function createFootballCampaignFromDataPack(
  pack: DataPackV1,
  options: {
    seed: number;
    seasonYear?: number;
    strategyByClubId?: Readonly<Record<string, string>>;
    managedClubId?: string;
  },
): FootballCampaign {
  const universe = footballUniverseFromDataPack(pack, {
    seasonYear: options.seasonYear ?? 2026,
  });
  applyStrategyOverrides(universe, options.strategyByClubId);
  const seasonSeed = (options.seed + 17) >>> 0;
  return createFootballCampaignFromUniverse(universe, seasonSeed, {
    seed: options.seed,
    teams: universe.participants.length,
    ...(options.managedClubId === undefined ? {} : { managedClubId: options.managedClubId }),
  });
}

/** Persist a preferred XI for a club (manager mode). */
export function setFootballClubLineup(
  campaign: FootballCampaign,
  clubId: string,
  slots: readonly FootballLineupSlot[],
): { ok: true } | { ok: false; reason: string } {
  const club = campaign.universe.participants.find((participant) => participant.id === clubId);
  if (!club) return { ok: false, reason: `club not found: ${clubId}` };
  if (campaign.managedClubId && clubId !== campaign.managedClubId) {
    return { ok: false, reason: "can only edit the managed club lineup" };
  }
  const validated = validateFootballLineup(club, campaign.universe.athletes, slots);
  if (!validated.ok) return validated;
  const map = { ...(campaign.lineupByClubId ?? {}) };
  map[clubId] = validated.slots;
  campaign.lineupByClubId = map;
  return { ok: true };
}

/**
 * Advance calendar days until the managed club's next fixture day is played, then pause.
 */
export function advanceToManagedMatchday(campaign: FootballCampaign): FootballCampaign {
  if (!campaign.managedClubId) {
    throw new Error("advanceToManagedMatchday requires managedClubId");
  }
  if (campaign.phase === "ended") return campaign;

  const clubId = campaign.managedClubId;
  let guard = 0;
  while (campaign.phase === "playing" && guard < 500) {
    guard += 1;
    const day = campaign.currentDate;
    const managedToday = campaign.fixtures.some(
      (fixture) =>
        fixture.scheduledOn === day &&
        !fixture.result &&
        fixture.participantIds.some((id) => id === clubId),
    );
    advanceFootballDay(campaign);
    if (managedToday) break;

    const remaining = campaign.fixtures.some(
      (fixture) => !fixture.result && fixture.participantIds.some((id) => id === clubId),
    );
    if (!remaining) break;
  }
  return campaign;
}

/**
 * Advances one calendar day: daily recovery, optional winter window,
 * fixtures scheduled for `currentDate`, then bump the clock.
 */
export function advanceFootballDay(campaign: FootballCampaign): FootballCampaign {
  if (campaign.phase === "ended") return campaign;

  applyDailyRecovery(campaign);

  const seasonRng = createRng(campaign.rngState);

  if (!campaign.winterDone && campaign.currentDate === campaign.winterDate) {
    campaign.marketEvents.push(
      ...runFootballTransferWindow(campaign.universe, seasonRng, { maxTransfers: 6 }),
    );
    campaign.winterDone = true;
  }

  const todays = campaign.fixtures.filter(
    (fixture) => fixture.scheduledOn === campaign.currentDate && !fixture.result,
  );
  for (const fixture of todays) {
    simulateFixture(campaign, fixture);
  }

  campaign.rngState = seasonRng.state();
  syncNextRoundFromResults(campaign);

  const unfinished = campaign.fixtures.some((fixture) => !fixture.result);
  if (!unfinished) {
    return finishFootballSeason(campaign);
  }

  campaign.currentDate = addDaysIso(campaign.currentDate, 1);
  return campaign;
}

/** Advance up to `count` calendar days (or until the season ends). */
export function advanceFootballDays(campaign: FootballCampaign, count: number): FootballCampaign {
  const n = Math.max(0, Math.floor(count));
  for (let i = 0; i < n; i += 1) {
    if (campaign.phase === "ended") break;
    advanceFootballDay(campaign);
  }
  return campaign;
}

/**
 * Compatibility shortcut: play the next scheduled round in one step
 * (legacy recovery semantics — used for seed-parity tests / CLI).
 */
export function advanceFootballMatchday(campaign: FootballCampaign): FootballCampaign {
  if (campaign.phase === "ended") return campaign;

  const roundIndex = campaign.rounds.indexOf(campaign.nextRound);
  if (roundIndex < 0) {
    return finishFootballSeason(campaign);
  }

  const seasonRng = createRng(campaign.rngState);

  if (campaign.nextRound === campaign.winterRound && !campaign.winterDone) {
    campaign.marketEvents.push(
      ...runFootballTransferWindow(campaign.universe, seasonRng, { maxTransfers: 6 }),
    );
    campaign.winterDone = true;
  }

  simulateRound(campaign, campaign.nextRound);
  campaign.rngState = seasonRng.state();

  // Keep the calendar clock aligned with the round just played.
  const played = campaign.fixtures.find((fixture) => fixture.round === campaign.nextRound);
  if (played?.scheduledOn) {
    campaign.currentDate = addDaysIso(played.scheduledOn, 1);
  }

  const nextIndex = roundIndex + 1;
  if (nextIndex >= campaign.rounds.length) {
    campaign.nextRound = campaign.nextRound + 1;
    return finishFootballSeason(campaign);
  }

  campaign.nextRound = campaign.rounds[nextIndex]!;
  return campaign;
}

/** Advance up to `count` matchdays (or until the season ends). */
export function advanceFootballMatchdays(
  campaign: FootballCampaign,
  count: number,
): FootballCampaign {
  const n = Math.max(0, Math.floor(count));
  for (let i = 0; i < n; i += 1) {
    if (campaign.phase === "ended") break;
    advanceFootballMatchday(campaign);
  }
  return campaign;
}

/** Play the remaining schedule through end-of-season (matchday path for determinism). */
export function playFootballCampaignToEnd(campaign: FootballCampaign): FootballCampaign {
  while (campaign.phase !== "ended") {
    advanceFootballMatchday(campaign);
  }
  return campaign;
}

/** Play remaining days through end-of-season (calendar path used by desktop). */
export function playFootballCampaignToEndByDay(campaign: FootballCampaign): FootballCampaign {
  let guard = 0;
  const last = lastScheduledDate(campaign.fixtures);
  const maxDays = last
    ? Math.max(365, campaign.totalRounds * 7 + 30)
    : campaign.totalRounds * 7 + 30;
  while (campaign.phase !== "ended" && guard < maxDays) {
    advanceFootballDay(campaign);
    guard += 1;
  }
  if (campaign.phase !== "ended") {
    finishFootballSeason(campaign);
  }
  return campaign;
}

/** Simulates one league season on an existing universe and ages the squad afterward. */
export function simulateFootballSeason(universe: FootballUniverse, seed: number): SeasonResult {
  const campaign = createFootballCampaignFromUniverse(universe, seed, {
    seed,
    teams: universe.participants.length,
  });
  playFootballCampaignToEnd(campaign);
  return campaignToSeasonResult(campaign);
}

export function runFootballSeason(options: RunSeasonOptions): SeasonResult {
  const campaign = createFootballCampaign(options);
  playFootballCampaignToEnd(campaign);
  return campaignToSeasonResult(campaign);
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

export function footballCampaignSnapshot(campaign: FootballCampaign): SeasonResult {
  return campaignToSeasonResult(campaign);
}
