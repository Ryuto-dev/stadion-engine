// SPDX-License-Identifier: AGPL-3.0-or-later
import type { ParticipantId, Rng } from "@stadion-engine/kernel";
import { samplePoisson } from "./poisson.js";

export const FOOTBALL_EVENT_KINDS = ["chance", "shot", "goal", "yellowCard", "redCard"] as const;

export type FootballEventKind = (typeof FOOTBALL_EVENT_KINDS)[number];

export interface FootballMatchEvent {
  minute: number;
  kind: FootballEventKind;
  participantId: ParticipantId;
}

/** Minute weights favoring late first half and final 15 minutes. */
const MINUTE_WEIGHTS: number[] = (() => {
  const weights = Array.from({ length: 90 }, (_, index) => {
    const minute = index + 1;
    if (minute <= 15) return 0.85;
    if (minute <= 30) return 1;
    if (minute <= 45) return 1.15;
    if (minute <= 60) return 1;
    if (minute <= 75) return 1.05;
    return 1.25;
  });
  return weights;
})();

const MINUTE_WEIGHT_TOTAL = MINUTE_WEIGHTS.reduce((sum, weight) => sum + weight, 0);

function sampleMinute(rng: Rng): number {
  let roll = rng.next() * MINUTE_WEIGHT_TOTAL;
  for (let index = 0; index < MINUTE_WEIGHTS.length; index += 1) {
    roll -= MINUTE_WEIGHTS[index] ?? 0;
    if (roll <= 0) {
      return index + 1;
    }
  }
  return 90;
}

function pushTimedEvents(
  events: FootballMatchEvent[],
  count: number,
  kind: FootballEventKind,
  participantId: ParticipantId,
  rng: Rng,
): void {
  for (let i = 0; i < count; i += 1) {
    events.push({
      minute: sampleMinute(rng),
      kind,
      participantId,
    });
  }
}

export interface EventBuildInput {
  homeId: ParticipantId;
  awayId: ParticipantId;
  homeGoals: number;
  awayGoals: number;
}

/**
 * Builds a chronological event list from scored goals plus supporting
 * chances/shots/cards. Counts are stochastic but driven only by `rng`.
 */
export function buildMatchEvents(input: EventBuildInput, rng: Rng): FootballMatchEvent[] {
  const events: FootballMatchEvent[] = [];

  pushTimedEvents(events, input.homeGoals, "goal", input.homeId, rng);
  pushTimedEvents(events, input.awayGoals, "goal", input.awayId, rng);

  // Extra shots beyond goals; chances slightly above shots.
  const homeShots = input.homeGoals + samplePoisson(3.2, rng);
  const awayShots = input.awayGoals + samplePoisson(3.2, rng);
  const homeChances = homeShots + samplePoisson(1.4, rng);
  const awayChances = awayShots + samplePoisson(1.4, rng);

  pushTimedEvents(events, homeChances, "chance", input.homeId, rng);
  pushTimedEvents(events, awayChances, "chance", input.awayId, rng);
  pushTimedEvents(events, homeShots, "shot", input.homeId, rng);
  pushTimedEvents(events, awayShots, "shot", input.awayId, rng);

  pushTimedEvents(events, samplePoisson(2.1, rng), "yellowCard", input.homeId, rng);
  pushTimedEvents(events, samplePoisson(2.1, rng), "yellowCard", input.awayId, rng);
  pushTimedEvents(events, samplePoisson(0.08, rng), "redCard", input.homeId, rng);
  pushTimedEvents(events, samplePoisson(0.08, rng), "redCard", input.awayId, rng);

  events.sort((a, b) => a.minute - b.minute || a.kind.localeCompare(b.kind));
  return events;
}
