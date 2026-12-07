// SPDX-License-Identifier: AGPL-3.0-or-later

/** Data Pack schema version shipped with Milestone 5. */
export const DATA_PACK_SCHEMA_VERSION = 1 as const;

export type DataPackSportId = "football" | "basketball" | (string & {});

export const IMPLEMENTED_DATA_PACK_SPORTS = ["football", "basketball"] as const;

export interface DataPackManifestV1 {
  schemaVersion: typeof DATA_PACK_SCHEMA_VERSION;
  id: string;
  name: string;
  sport: DataPackSportId;
  license: string;
  author: string;
  description?: string;
  files: {
    teams: string;
    athletes: string;
    competitions: string;
  };
}

export interface DataPackTeamRow {
  id: string;
  name: string;
  reputation: number;
  balance: number;
  transferBudget: number;
  wageBudget: number;
  strategyId: string;
}

export interface DataPackAthleteRow {
  id: string;
  teamId: string;
  name: string;
  birthDate: string;
  /** Pipe-separated positions, e.g. `mf|fw`. */
  positions: string[];
  currentAbility: number;
  potentialAbility: number;
  wage: number;
  contractExpires: string;
  /** Sport-specific numeric attributes keyed by name. */
  attributes: Record<string, number>;
}

export interface DataPackCompetitionV1 {
  id: string;
  name: string;
  format: "roundRobin";
  legs: 1 | 2;
  teamIds: string[];
  tieBreakers: string[];
}

export interface DataPackV1 {
  manifest: DataPackManifestV1;
  teams: DataPackTeamRow[];
  athletes: DataPackAthleteRow[];
  competitions: DataPackCompetitionV1[];
}

export interface ValidationIssue {
  path: string;
  code: string;
  message: string;
}

export type ValidateDataPackResult =
  | { ok: true; pack: DataPackV1; warnings: ValidationIssue[] }
  | { ok: false; errors: ValidationIssue[]; warnings: ValidationIssue[] };
