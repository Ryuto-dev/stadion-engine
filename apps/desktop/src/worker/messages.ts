// SPDX-License-Identifier: AGPL-3.0-or-later
import type { FootballSavePayload } from "@stadion-engine/football";

export interface SimulateRequest {
  type: "simulate";
  seed: number;
  teams: number;
  /** Optional strategy overrides keyed by club id. */
  strategyByClubId?: Record<string, string>;
}

export interface LoadRequest {
  type: "load";
  seed: number;
  teams: number;
  payload: FootballSavePayload;
}

export interface LineupPlayerView {
  athleteId: string;
  name: string;
  position: string;
  currentAbility: number;
  form: number;
  attributes: Record<string, number>;
}

export interface ClubView {
  id: string;
  name: string;
  reputation: number;
  strategyId: string;
  lineup: LineupPlayerView[];
  balance: number;
  transferBudget: number;
  wageBudget: number;
}

export interface FixtureView {
  id: string;
  round: number;
  homeId: string;
  awayId: string;
  homeName: string;
  awayName: string;
  homeScore: number | null;
  awayScore: number | null;
}

export interface StandingView {
  participantId: string;
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  scoreFor: number;
  scoreAgainst: number;
  points: number;
}

export interface MarketEventView {
  kind: "transfer" | "renewal" | "listed";
  athleteId: string;
  athleteName: string;
  fromId?: string;
  toId?: string;
  fee?: number;
  wage?: number;
  detail: string;
}

export interface SeasonView {
  seed: number;
  teams: number;
  seasonYear: number;
  standings: StandingView[];
  clubs: ClubView[];
  fixtures: FixtureView[];
  marketEvents: MarketEventView[];
}

export type WorkerRequest = SimulateRequest | LoadRequest;

export type WorkerResponse =
  | { type: "ok"; season: SeasonView; savePayload: FootballSavePayload }
  | { type: "error"; message: string };
