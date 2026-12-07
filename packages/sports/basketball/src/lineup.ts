// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Athlete, Participant } from "@stadion-engine/kernel";
import {
  BASKETBALL_POSITIONS,
  type BasketballAttributes,
  type BasketballPosition,
} from "./attributes.js";
import type { BasketballLineupPlayer } from "./sheet.js";

function primaryPosition(athlete: Athlete<BasketballAttributes>): BasketballPosition {
  const raw = athlete.positions[0];
  if (raw && (BASKETBALL_POSITIONS as readonly string[]).includes(raw)) {
    return raw as BasketballPosition;
  }
  return "sf";
}

function isAvailable(athlete: Athlete<BasketballAttributes>): boolean {
  return athlete.injuryDaysRemaining <= 0;
}

/** Picks one starter per position, preferring higher current ability. */
export function selectStartingFive(
  participant: Participant,
  athletes: Readonly<Record<string, Athlete<BasketballAttributes>>>,
): BasketballLineupPlayer[] {
  const squad = participant.squad
    .map((id) => athletes[id])
    .filter((athlete): athlete is Athlete<BasketballAttributes> => Boolean(athlete))
    .filter(isAvailable)
    .sort((a, b) => b.currentAbility - a.currentAbility);

  const starters: BasketballLineupPlayer[] = [];
  const used = new Set<string>();

  for (const position of BASKETBALL_POSITIONS) {
    const candidate =
      squad.find((athlete) => !used.has(athlete.id) && primaryPosition(athlete) === position) ??
      squad.find((athlete) => !used.has(athlete.id));
    if (!candidate) continue;
    used.add(candidate.id);
    starters.push({
      athleteId: candidate.id,
      position,
      attributes: candidate.attributes,
      currentAbility: candidate.currentAbility,
      form: candidate.form,
      fatigue: candidate.fatigue,
    });
  }

  return starters;
}
