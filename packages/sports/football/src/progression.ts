// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Athlete, Rng } from "@stadion-engine/kernel";
import { createDefaultFootballAttributes, type FootballAttributes } from "./attributes.js";
import { consistencyFormDriftScale } from "./hidden.js";

export const PEAK_AGE = 28;
export const MAX_ATTRIBUTE = 20;
export const MIN_ATTRIBUTE = 1;
export const MAX_ABILITY = 200;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function athleteAge(athlete: Athlete<FootballAttributes>, seasonYear: number): number {
  const birthYear = Number(athlete.birthDate.slice(0, 4));
  return seasonYear - birthYear;
}

function scaleAttributesToCa(
  attributes: FootballAttributes,
  currentAbility: number,
): FootballAttributes {
  // Map CA (1-200) roughly onto attribute mean (~1-20).
  const targetMean = clamp(currentAbility / 10, MIN_ATTRIBUTE, MAX_ATTRIBUTE);
  const keys = Object.keys(attributes) as (keyof FootballAttributes)[];
  const currentMean = keys.reduce((sum, key) => sum + attributes[key], 0) / keys.length;
  const factor = currentMean === 0 ? 1 : targetMean / currentMean;

  const next = createDefaultFootballAttributes(10);
  for (const key of keys) {
    next[key] = clamp(Math.round(attributes[key] * factor), MIN_ATTRIBUTE, MAX_ATTRIBUTE);
  }
  return next;
}

/**
 * End-of-season development: approach PA before peak age, decline after.
 * Attributes are rescaled from CA so they cannot inflate unbounded.
 */
export function developAthlete(
  athlete: Athlete<FootballAttributes>,
  seasonYear: number,
  rng: Rng,
): Athlete<FootballAttributes> {
  const age = athleteAge(athlete, seasonYear);
  let currentAbility = athlete.currentAbility;
  let potentialAbility = athlete.potentialAbility;

  if (age <= PEAK_AGE) {
    const room = Math.max(0, potentialAbility - currentAbility);
    const gain = room * (0.08 + rng.next() * 0.07);
    currentAbility = clamp(currentAbility + gain, 1, MAX_ABILITY);
  } else {
    const decline = 1.5 + (age - PEAK_AGE) * 0.35 + rng.next();
    currentAbility = clamp(currentAbility - decline, 1, MAX_ABILITY);
    potentialAbility = clamp(Math.min(potentialAbility, currentAbility + 8), 1, MAX_ABILITY);
  }

  return {
    ...athlete,
    currentAbility: Math.round(currentAbility),
    potentialAbility: Math.round(potentialAbility),
    attributes: scaleAttributesToCa(athlete.attributes, currentAbility),
    form: clamp(0.9 + rng.next() * 0.2, 0.8, 1.2),
    fatigue: clamp(athlete.fatigue * 0.35, 0, 100),
    injuryDaysRemaining: Math.max(0, athlete.injuryDaysRemaining - 30),
  };
}

export function applyMatchFatigue(
  athlete: Athlete<FootballAttributes>,
  played: boolean,
  rng: Rng,
  options: { pressing?: number } = {},
): Athlete<FootballAttributes> {
  if (!played) {
    return {
      ...athlete,
      fatigue: clamp(athlete.fatigue - 4, 0, 100),
    };
  }

  // High pressing (0–100) adds modest extra fatigue for starters.
  const press = Math.max(0, Math.min(100, options.pressing ?? 50));
  const pressExtra = ((press - 50) / 50) * 4;
  const gain = 8 + rng.next() * 10 + pressExtra;
  const fatigue = clamp(athlete.fatigue + gain, 0, 100);
  let injuryDaysRemaining = athlete.injuryDaysRemaining;

  // Higher fatigue => higher injury chance; capped so seasons stay playable.
  const injuryChance = 0.02 + fatigue / 500 + Math.max(0, pressExtra) / 200;
  if (rng.next() < injuryChance) {
    injuryDaysRemaining = Math.max(injuryDaysRemaining, 7 + Math.floor(rng.next() * 21));
  }

  return { ...athlete, fatigue, injuryDaysRemaining };
}

export function recoverBetweenMatchdays(
  athlete: Athlete<FootballAttributes>,
): Athlete<FootballAttributes> {
  return {
    ...athlete,
    fatigue: clamp(athlete.fatigue - 6, 0, 100),
    injuryDaysRemaining: Math.max(0, athlete.injuryDaysRemaining - 3),
  };
}

/** One calendar-day recovery tick (injuries, fatigue, slight form drift toward 1). */
export function recoverDaily(athlete: Athlete<FootballAttributes>): Athlete<FootballAttributes> {
  const baseDrift = athlete.form < 1 ? 0.01 : athlete.form > 1 ? -0.01 : 0;
  const formDrift = baseDrift * consistencyFormDriftScale(athlete.consistency);
  return {
    ...athlete,
    fatigue: clamp(athlete.fatigue - 1, 0, 100),
    injuryDaysRemaining: Math.max(0, athlete.injuryDaysRemaining - 1),
    form: clamp(athlete.form + formDrift, 0.8, 1.2),
  };
}

export function isAvailable(athlete: Athlete<FootballAttributes>): boolean {
  return athlete.injuryDaysRemaining <= 0;
}
