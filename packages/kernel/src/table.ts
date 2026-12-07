// SPDX-License-Identifier: AGPL-3.0-or-later
import type { PointsRules } from "./sport-pack.js";
import type { ParticipantId } from "./ids.js";
import type { Fixture, MatchOutcome, TieBreakCriterion } from "./types.js";

export interface StandingRow {
  participantId: ParticipantId;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  scoreFor: number;
  scoreAgainst: number;
  points: number;
}

export function createEmptyStandings(participantIds: readonly ParticipantId[]): StandingRow[] {
  return participantIds.map((participantId) => ({
    participantId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    scoreFor: 0,
    scoreAgainst: 0,
    points: 0,
  }));
}

export function scoreDifference(row: StandingRow): number {
  return row.scoreFor - row.scoreAgainst;
}

function requireScore(outcome: MatchOutcome, participantId: ParticipantId): number {
  const score = outcome.scores[participantId];
  if (score === undefined) {
    throw new Error(`match outcome missing score for ${participantId}`);
  }
  return score;
}

/** Applies one finished fixture to mutable standings rows. */
export function applyFixtureResult(
  standings: StandingRow[],
  fixture: Fixture,
  outcome: MatchOutcome,
  points: PointsRules,
): void {
  const homeId = fixture.participantIds[0];
  const awayId = fixture.participantIds[1];
  if (!homeId || !awayId) {
    throw new Error("fixture requires two participants");
  }

  const home = standings.find((row) => row.participantId === homeId);
  const away = standings.find((row) => row.participantId === awayId);
  if (!home || !away) {
    throw new Error("standings missing fixture participants");
  }

  const homeScore = requireScore(outcome, homeId);
  const awayScore = requireScore(outcome, awayId);

  home.played += 1;
  away.played += 1;
  home.scoreFor += homeScore;
  home.scoreAgainst += awayScore;
  away.scoreFor += awayScore;
  away.scoreAgainst += homeScore;

  if (homeScore > awayScore) {
    home.won += 1;
    away.lost += 1;
    home.points += points.win;
    away.points += points.loss;
  } else if (awayScore > homeScore) {
    away.won += 1;
    home.lost += 1;
    away.points += points.win;
    home.points += points.loss;
  } else {
    home.drawn += 1;
    away.drawn += 1;
    home.points += points.draw;
    away.points += points.draw;
  }
}

interface HeadToHeadStats {
  points: number;
  scoreDifference: number;
  scoreFor: number;
}

function headToHeadStats(
  left: ParticipantId,
  right: ParticipantId,
  fixtures: readonly Fixture[],
  points: PointsRules,
): HeadToHeadStats {
  const stats: HeadToHeadStats = { points: 0, scoreDifference: 0, scoreFor: 0 };

  for (const fixture of fixtures) {
    const result = fixture.result;
    if (!result) continue;
    const ids = fixture.participantIds;
    if (!ids.includes(left) || !ids.includes(right)) continue;

    const leftScore = requireScore(result, left);
    const rightScore = requireScore(result, right);
    stats.scoreFor += leftScore;
    stats.scoreDifference += leftScore - rightScore;

    if (leftScore > rightScore) stats.points += points.win;
    else if (leftScore < rightScore) stats.points += points.loss;
    else stats.points += points.draw;
  }

  return stats;
}

function compareByCriterion(
  a: StandingRow,
  b: StandingRow,
  criterion: TieBreakCriterion,
  fixtures: readonly Fixture[],
  points: PointsRules,
): number {
  switch (criterion) {
    case "points":
      return b.points - a.points;
    case "scoreDifference":
      return scoreDifference(b) - scoreDifference(a);
    case "scoreFor":
      return b.scoreFor - a.scoreFor;
    case "headToHead": {
      const aStats = headToHeadStats(a.participantId, b.participantId, fixtures, points);
      const bStats = headToHeadStats(b.participantId, a.participantId, fixtures, points);
      return (
        bStats.points - aStats.points ||
        bStats.scoreDifference - aStats.scoreDifference ||
        bStats.scoreFor - aStats.scoreFor
      );
    }
    case "participantName":
      return a.participantId.localeCompare(b.participantId);
    default:
      return 0;
  }
}

export interface SortStandingsOptions {
  standings: readonly StandingRow[];
  tieBreakers: readonly TieBreakCriterion[];
  points: PointsRules;
  /** Completed fixtures (with results) used for head-to-head. */
  fixtures?: readonly Fixture[];
}

/** Returns a new array sorted by the configured tie-break chain. */
export function sortStandings(options: SortStandingsOptions): StandingRow[] {
  const fixtures = options.fixtures ?? [];
  return [...options.standings].sort((a, b) => {
    for (const criterion of options.tieBreakers) {
      const delta = compareByCriterion(a, b, criterion, fixtures, options.points);
      if (delta !== 0) return delta;
    }
    return a.participantId.localeCompare(b.participantId);
  });
}
