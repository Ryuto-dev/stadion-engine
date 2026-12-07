// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Rng } from "./rng.js";
import type { Athlete, MatchOutcome, TieBreakCriterion } from "./types.js";
import type { ParticipantId } from "./ids.js";

/**
 * Input to a match simulation. `sheet` carries sport-specific line-ups,
 * tactics, and other presentation the kernel does not interpret.
 */
export interface MatchInput<TSheet = unknown> {
  /** Participants in stable order; for two-sided sports, index 0 is home. */
  participants: readonly ParticipantId[];
  sheet: TSheet;
}

/**
 * Pluggable match simulator. Higher fidelity levels are new implementations.
 */
export interface MatchEngine<TSheet = unknown, TResult extends MatchOutcome = MatchOutcome> {
  readonly id: string;
  readonly version: string;
  simulate(input: MatchInput<TSheet>, rng: Rng): TResult;
}

export interface PointsRules {
  win: number;
  draw: number;
  loss: number;
}

/** Competition scoring rules the kernel can apply without sport vocabulary. */
export interface CompetitionRules {
  points: PointsRules;
  tieBreakers: readonly TieBreakCriterion[];
}

/**
 * Describes how athletes work for a sport: positions, attributes, and optional
 * development. Concrete attribute shapes belong to the sport pack.
 */
export interface AthleteModel<TAttributes = Record<string, number>> {
  readonly positions: readonly string[];
  readonly attributeKeys: readonly string[];
  createDefaultAttributes(): TAttributes;
  develop?(athlete: Athlete<TAttributes>, days: number, rng: Rng): Athlete<TAttributes>;
}

/**
 * Procedural generation hooks for a sport.
 * Expanded in Milestone 2; kept minimal so packs can register early.
 */
export interface SportGenerators {
  readonly id: string;
}

/**
 * A complete sport module the kernel can host.
 * Validated with football and basketball (Milestone 6); see docs/sport-packs.md.
 */
export interface SportPack<
  TSheet = unknown,
  TResult extends MatchOutcome = MatchOutcome,
  TAttributes = Record<string, number>,
> {
  readonly id: string;
  readonly version: string;
  readonly matchEngine: MatchEngine<TSheet, TResult>;
  readonly competitionRules: CompetitionRules;
  readonly athleteModel: AthleteModel<TAttributes>;
  readonly generators: SportGenerators;
}
