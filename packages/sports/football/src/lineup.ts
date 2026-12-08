// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Athlete, Participant } from "@stadion-engine/kernel";
import { type FootballAttributes, type FootballPosition } from "./attributes.js";
import { isAvailable } from "./progression.js";
import type { FootballLineupPlayer } from "./sheet.js";

const STARTING_SHAPE: FootballPosition[] = [
  "gk",
  "df",
  "df",
  "df",
  "df",
  "mf",
  "mf",
  "mf",
  "fw",
  "fw",
  "fw",
];

function abilityScore(athlete: Athlete<FootballAttributes>): number {
  return athlete.currentAbility * athlete.form - athlete.fatigue * 0.25;
}

/**
 * Picks an 11 from the squad for Level-1 sheets.
 * Falls back across positions when injuries deplete a sector.
 */
export function selectStartingEleven(
  participant: Participant,
  athletes: Record<string, Athlete<FootballAttributes>>,
): FootballLineupPlayer[] {
  const available = participant.squad
    .map((id) => athletes[id])
    .filter((athlete): athlete is Athlete<FootballAttributes> =>
      Boolean(athlete && isAvailable(athlete)),
    )
    .sort((a, b) => abilityScore(b) - abilityScore(a));

  const selectedIds = new Set<string>();
  const lineup: FootballLineupPlayer[] = [];

  for (const position of STARTING_SHAPE) {
    const candidate =
      available.find(
        (athlete) => !selectedIds.has(athlete.id) && athlete.positions.includes(position),
      ) ?? available.find((athlete) => !selectedIds.has(athlete.id));

    if (!candidate) {
      break;
    }

    selectedIds.add(candidate.id);
    lineup.push({
      athleteId: candidate.id,
      position,
      attributes: candidate.attributes,
      form: candidate.form,
      fatigue: candidate.fatigue,
      ...(candidate.consistency === undefined ? {} : { consistency: candidate.consistency }),
      ...(candidate.bigGame === undefined ? {} : { bigGame: candidate.bigGame }),
    });
  }

  // Emergency fill if injuries leave fewer than 11 distinct players.
  while (lineup.length < 11) {
    const filler = available.find((athlete) => !selectedIds.has(athlete.id));
    if (!filler) {
      // Duplicate the best available as a last resort so matches can still run.
      const any = available[0] ?? Object.values(athletes)[0];
      if (!any) break;
      lineup.push({
        athleteId: any.id,
        position: STARTING_SHAPE[lineup.length] ?? "mf",
        attributes: any.attributes,
        form: Math.max(0.7, any.form - 0.15),
      });
      break;
    }
    selectedIds.add(filler.id);
    lineup.push({
      athleteId: filler.id,
      position: STARTING_SHAPE[lineup.length] ?? "mf",
      attributes: filler.attributes,
      form: filler.form,
    });
  }

  return lineup;
}
