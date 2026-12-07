// SPDX-License-Identifier: AGPL-3.0-or-later
import { fixtureId, type CompetitionId, type ParticipantId } from "./ids.js";
import type { Fixture } from "./types.js";

export interface RoundRobinOptions {
  competitionId: CompetitionId;
  participantIds: readonly ParticipantId[];
  /** 1 = single round-robin, 2 = home and away. */
  legs?: 1 | 2;
}

/**
 * Builds a circle-method round-robin schedule.
 * Odd participant counts get a synthetic bye slot that is skipped in fixtures.
 */
export function generateRoundRobinFixtures(options: RoundRobinOptions): Fixture[] {
  const legs = options.legs ?? 2;
  const competitionId = options.competitionId;
  const input = [...options.participantIds];

  if (input.length < 2) {
    return [];
  }

  const slots: Array<ParticipantId | null> = input.length % 2 === 0 ? [...input] : [...input, null];
  const n = slots.length;
  const roundsPerLeg = n - 1;
  const half = n / 2;
  const fixtures: Fixture[] = [];
  let fixtureSerial = 0;

  for (let leg = 0; leg < legs; leg += 1) {
    const arrangement: Array<ParticipantId | null> = [...slots];

    for (let roundOffset = 0; roundOffset < roundsPerLeg; roundOffset += 1) {
      const round = leg * roundsPerLeg + roundOffset + 1;

      for (let i = 0; i < half; i += 1) {
        let home = arrangement[i] ?? null;
        let away = arrangement[n - 1 - i] ?? null;
        if (!home || !away) {
          continue;
        }

        if (leg === 1) {
          const swappedHome = away;
          const swappedAway = home;
          home = swappedHome;
          away = swappedAway;
        }

        fixtureSerial += 1;
        fixtures.push({
          id: fixtureId(`${competitionId}-r${round}-f${fixtureSerial}`),
          competitionId,
          round,
          participantIds: [home, away],
        });
      }

      // Rotate all but the first slot clockwise.
      const fixed = arrangement[0] ?? null;
      const rest = arrangement.slice(1);
      const last = rest.pop();
      if (last === undefined) {
        break;
      }
      arrangement.splice(0, arrangement.length, fixed, last, ...rest);
    }
  }

  return fixtures;
}

export function groupFixturesByRound(fixtures: readonly Fixture[]): Map<number, Fixture[]> {
  const byRound = new Map<number, Fixture[]>();
  for (const fixture of fixtures) {
    const bucket = byRound.get(fixture.round) ?? [];
    bucket.push(fixture);
    byRound.set(fixture.round, bucket);
  }
  return byRound;
}
