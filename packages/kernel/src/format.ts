// SPDX-License-Identifier: AGPL-3.0-or-later
import { scoreDifference, type StandingRow } from "./table.js";

export interface FormatStandingsOptions {
  /** Column header for points/goals/runs scored (default: SF). */
  scoreForLabel?: string;
  /** Column header for points/goals/runs conceded (default: SA). */
  scoreAgainstLabel?: string;
  /** Column header for score difference (default: SD). */
  scoreDiffLabel?: string;
  /** Participant column header (default: Club). */
  participantLabel?: string;
}

/** Formats standings as a fixed-width ASCII table for CLI/logs. */
export function formatStandingsTable(
  standings: readonly StandingRow[],
  nameById: Readonly<Record<string, string>>,
  options: FormatStandingsOptions = {},
): string {
  const scoreForLabel = (options.scoreForLabel ?? "SF").padStart(3).slice(-3);
  const scoreAgainstLabel = (options.scoreAgainstLabel ?? "SA").padStart(3).slice(-3);
  const scoreDiffLabel = (options.scoreDiffLabel ?? "SD").padStart(4).slice(-4);
  const participantLabel = (options.participantLabel ?? "Club").padEnd(24).slice(0, 24);

  const header = `Pos  ${participantLabel} P   W   D   L  ${scoreForLabel} ${scoreAgainstLabel} ${scoreDiffLabel}   Pts`;
  const lines = standings.map((row, index) => {
    const name = (nameById[row.participantId] ?? row.participantId).padEnd(24).slice(0, 24);
    const diff = scoreDifference(row);
    return [
      String(index + 1).padStart(3),
      name,
      String(row.played).padStart(3),
      String(row.won).padStart(3),
      String(row.drawn).padStart(3),
      String(row.lost).padStart(3),
      String(row.scoreFor).padStart(3),
      String(row.scoreAgainst).padStart(3),
      String(diff).padStart(4),
      String(row.points).padStart(5),
    ].join(" ");
  });
  return [header, ...lines].join("\n");
}
