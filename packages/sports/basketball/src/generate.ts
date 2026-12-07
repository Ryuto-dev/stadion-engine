// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  athleteId,
  competitionId,
  participantId,
  type Athlete,
  type Competition,
  type Participant,
  type Rng,
} from "@stadion-engine/kernel";
import {
  createDefaultBasketballAttributes,
  type BasketballAttributes,
  type BasketballPosition,
} from "./attributes.js";
import { generateClubName, generatePersonName } from "./names.js";

const SQUAD_TEMPLATE: BasketballPosition[] = [
  "pg",
  "pg",
  "sg",
  "sg",
  "sf",
  "sf",
  "pf",
  "pf",
  "c",
  "c",
  "sf",
  "pg",
];

const MIN_ATTRIBUTE = 1;
const MAX_ATTRIBUTE = 20;
const MAX_ABILITY = 180;

export interface BasketballUniverse {
  seasonYear: number;
  participants: Participant[];
  athletes: Record<string, Athlete<BasketballAttributes>>;
  competition: Competition;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng.next() * (max - min + 1));
}

function rollAbility(
  rng: Rng,
  clubReputation: number,
): { currentAbility: number; potentialAbility: number } {
  const base = 75 + clubReputation / 80 + rng.next() * 35;
  const currentAbility = clamp(Math.round(base + rng.next() * 20), 45, 170);
  const potentialAbility = clamp(
    Math.round(currentAbility + 5 + rng.next() * 30),
    currentAbility,
    MAX_ABILITY,
  );
  return { currentAbility, potentialAbility };
}

function attributesFromAbility(rng: Rng, currentAbility: number): BasketballAttributes {
  const mean = clamp(currentAbility / 10, MIN_ATTRIBUTE, MAX_ATTRIBUTE);
  const attrs = createDefaultBasketballAttributes(mean);
  for (const key of Object.keys(attrs) as (keyof BasketballAttributes)[]) {
    const jitter = Math.round((rng.next() - 0.5) * 4);
    attrs[key] = clamp(Math.round(mean + jitter), MIN_ATTRIBUTE, MAX_ATTRIBUTE);
  }
  return attrs;
}

export function generateAthlete(
  rng: Rng,
  options: {
    id: string;
    clubId: Participant["id"];
    position: BasketballPosition;
    seasonYear: number;
    clubReputation: number;
  },
): Athlete<BasketballAttributes> {
  const age = randomInt(rng, 19, 34);
  const { currentAbility, potentialAbility } = rollAbility(rng, options.clubReputation);
  return {
    id: athleteId(options.id),
    name: generatePersonName(rng),
    birthDate: `${options.seasonYear - age}-07-01`,
    positions: [options.position],
    attributes: attributesFromAbility(rng, currentAbility),
    currentAbility,
    potentialAbility,
    contract: {
      participantId: options.clubId,
      wage: Math.round(currentAbility * 50),
      expiresOn: `${options.seasonYear + randomInt(rng, 1, 4)}-06-30`,
    },
    form: 0.95 + rng.next() * 0.1,
    fatigue: 0,
    injuryDaysRemaining: 0,
  };
}

export function generateClub(
  rng: Rng,
  options: { id: string; seasonYear: number; usedNames: Set<string> },
): { participant: Participant; athletes: Athlete<BasketballAttributes>[] } {
  const reputation = randomInt(rng, 40, 90);
  const clubId = participantId(options.id);
  const athletes = SQUAD_TEMPLATE.map((position, index) =>
    generateAthlete(rng, {
      id: `${options.id}-a${index + 1}`,
      clubId,
      position,
      seasonYear: options.seasonYear,
      clubReputation: reputation,
    }),
  );

  const participant: Participant = {
    id: clubId,
    name: generateClubName(rng, options.usedNames),
    reputation,
    squad: athletes.map((athlete) => athlete.id),
    defaultStrategyId: "balanced",
    finances: {
      balance: 5_000_000 + reputation * 40_000,
      transferBudget: 1_000_000 + reputation * 15_000,
      wageBudget: athletes.reduce((sum, athlete) => sum + (athlete.contract?.wage ?? 0), 0) * 1.2,
    },
  };

  return { participant, athletes };
}

export function generateBasketballUniverse(
  rng: Rng,
  options: { teamCount?: number; seasonYear?: number } = {},
): BasketballUniverse {
  const teamCount = options.teamCount ?? 10;
  const seasonYear = options.seasonYear ?? 2026;
  const usedNames = new Set<string>();
  const participants: Participant[] = [];
  const athletes: Record<string, Athlete<BasketballAttributes>> = {};

  for (let i = 0; i < teamCount; i += 1) {
    const generated = generateClub(rng, {
      id: `bball-club-${i + 1}`,
      seasonYear,
      usedNames,
    });
    participants.push(generated.participant);
    for (const athlete of generated.athletes) {
      athletes[athlete.id] = athlete;
    }
  }

  const competition: Competition = {
    id: competitionId("bball-league-1"),
    name: "Stadion Basketball League",
    format: { kind: "roundRobin", legs: 2 },
    participantIds: participants.map((participant) => participant.id),
    tieBreakers: ["points", "scoreDifference", "scoreFor", "headToHead", "participantName"],
  };

  return { seasonYear, participants, athletes, competition };
}
