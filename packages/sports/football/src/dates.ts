// SPDX-License-Identifier: AGPL-3.0-or-later
import { groupFixturesByRound, type Fixture } from "@stadion-engine/kernel";

/** Add calendar days to an ISO date (YYYY-MM-DD), using UTC noon to avoid DST edges. */
export function addDaysIso(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function compareIsoDates(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Assigns `scheduledOn` per round: season starts on `{year}-08-10`, +7 days between rounds.
 * Returns season start and the winter window date (mid-schedule round).
 */
export function assignRoundRobinDates(
  fixtures: Fixture[],
  seasonYear: number,
  rounds: readonly number[],
  winterRound: number,
): { seasonStartDate: string; winterDate: string } {
  const seasonStartDate = `${seasonYear}-08-10`;
  const byRound = groupFixturesByRound(fixtures);

  for (let index = 0; index < rounds.length; index += 1) {
    const round = rounds[index]!;
    const scheduledOn = addDaysIso(seasonStartDate, index * 7);
    for (const fixture of byRound.get(round) ?? []) {
      fixture.scheduledOn = scheduledOn;
    }
  }

  const winterIndex = Math.max(0, rounds.indexOf(winterRound));
  const winterDate = addDaysIso(seasonStartDate, winterIndex * 7);
  return { seasonStartDate, winterDate };
}

export function lastScheduledDate(fixtures: readonly Fixture[]): string | undefined {
  let last: string | undefined;
  for (const fixture of fixtures) {
    if (!fixture.scheduledOn) continue;
    if (!last || fixture.scheduledOn > last) last = fixture.scheduledOn;
  }
  return last;
}
