// SPDX-License-Identifier: AGPL-3.0-or-later

declare const athleteIdBrand: unique symbol;
declare const participantIdBrand: unique symbol;
declare const competitionIdBrand: unique symbol;
declare const fixtureIdBrand: unique symbol;

/** Opaque id for an athlete (sport-agnostic person). */
export type AthleteId = string & { readonly [athleteIdBrand]: void };

/** Opaque id for a competition participant (e.g. a club or side). */
export type ParticipantId = string & { readonly [participantIdBrand]: void };

/** Opaque id for a competition. */
export type CompetitionId = string & { readonly [competitionIdBrand]: void };

/** Opaque id for a fixture (scheduled match). */
export type FixtureId = string & { readonly [fixtureIdBrand]: void };

export function athleteId(value: string): AthleteId {
  return value as AthleteId;
}

export function participantId(value: string): ParticipantId {
  return value as ParticipantId;
}

export function competitionId(value: string): CompetitionId {
  return value as CompetitionId;
}

export function fixtureId(value: string): FixtureId {
  return value as FixtureId;
}
