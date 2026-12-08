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
  createDefaultFootballAttributes,
  type FootballAttributes,
  type FootballPosition,
} from "./attributes.js";
import { generateClubName, generatePersonName } from "./names.js";
import { clamp, MAX_ABILITY, MAX_ATTRIBUTE, MIN_ATTRIBUTE } from "./progression.js";
import type { FootballStrategyId } from "./tactics.js";

const STRATEGY_POOL: FootballStrategyId[] = ["balanced", "attacking", "defensive", "counter"];

const SQUAD_TEMPLATE: FootballPosition[] = [
  "gk",
  "gk",
  "df",
  "df",
  "df",
  "df",
  "df",
  "df",
  "mf",
  "mf",
  "mf",
  "mf",
  "mf",
  "mf",
  "fw",
  "fw",
  "fw",
  "fw",
];

function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng.next() * (max - min + 1));
}

function rollAbility(
  rng: Rng,
  clubReputation: number,
): {
  currentAbility: number;
  potentialAbility: number;
} {
  const base = 70 + clubReputation / 80 + rng.next() * 40;
  const currentAbility = clamp(Math.round(base + rng.next() * 25), 40, 170);
  const potentialAbility = clamp(
    Math.round(currentAbility + 5 + rng.next() * 35),
    currentAbility,
    MAX_ABILITY,
  );
  return { currentAbility, potentialAbility };
}

function attributesFromAbility(rng: Rng, currentAbility: number): FootballAttributes {
  const mean = clamp(currentAbility / 10, MIN_ATTRIBUTE, MAX_ATTRIBUTE);
  const attrs = createDefaultFootballAttributes(mean);
  for (const key of Object.keys(attrs) as (keyof FootballAttributes)[]) {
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
    position: FootballPosition;
    seasonYear: number;
    clubReputation: number;
  },
): Athlete<FootballAttributes> {
  const age = randomInt(rng, 17, 34);
  const birthDate = `${options.seasonYear - age}-07-01`;
  const { currentAbility, potentialAbility } = rollAbility(rng, options.clubReputation);

  return {
    id: athleteId(options.id),
    name: generatePersonName(rng),
    birthDate,
    positions: [options.position],
    attributes: attributesFromAbility(rng, currentAbility),
    currentAbility,
    potentialAbility,
    contract: {
      participantId: options.clubId,
      wage: Math.round(currentAbility * 40),
      expiresOn: `${options.seasonYear + randomInt(rng, 1, 4)}-06-30`,
    },
    form: 0.95 + rng.next() * 0.1,
    fatigue: 0,
    injuryDaysRemaining: 0,
    consistency: randomInt(rng, 25, 85),
    bigGame: randomInt(rng, 25, 85),
  };
}

export function generateClub(
  rng: Rng,
  options: { index: number; seasonYear: number; usedNames?: Set<string> },
): {
  participant: Participant;
  athletes: Athlete<FootballAttributes>[];
} {
  const id = participantId(`club-${options.index + 1}`);
  const reputation = randomInt(rng, 2_000, 9_000);
  const usedNames = options.usedNames ?? new Set<string>();
  let name = generateClubName(rng);
  let attempt = 0;
  while (usedNames.has(name) && attempt < 32) {
    name = generateClubName(rng);
    attempt += 1;
  }
  if (usedNames.has(name)) {
    name = `${name} ${options.index + 1}`;
  }
  usedNames.add(name);

  const athletes = SQUAD_TEMPLATE.map((position, slot) =>
    generateAthlete(rng, {
      id: `${id}-a${slot + 1}`,
      clubId: id,
      position,
      seasonYear: options.seasonYear,
      clubReputation: reputation,
    }),
  );

  return {
    participant: {
      id,
      name,
      reputation,
      squad: athletes.map((athlete) => athlete.id),
      defaultStrategyId: STRATEGY_POOL[randomInt(rng, 0, STRATEGY_POOL.length - 1)] ?? "balanced",
      finances: {
        balance: reputation * 120,
        transferBudget: reputation * 20,
        wageBudget: reputation * 8,
      },
    },
    athletes,
  };
}

export interface FootballUniverse {
  seasonYear: number;
  participants: Participant[];
  athletes: Record<string, Athlete<FootballAttributes>>;
  competition: Competition;
}

export function generateFootballUniverse(
  rng: Rng,
  options: { teamCount: number; seasonYear?: number; competitionName?: string },
): FootballUniverse {
  const seasonYear = options.seasonYear ?? 2026;
  const participants: Participant[] = [];
  const athletes: Record<string, Athlete<FootballAttributes>> = {};

  const usedNames = new Set<string>();
  for (let i = 0; i < options.teamCount; i += 1) {
    const club = generateClub(rng, { index: i, seasonYear, usedNames });
    participants.push(club.participant);
    for (const athlete of club.athletes) {
      athletes[athlete.id] = athlete;
    }
  }

  return {
    seasonYear,
    participants,
    athletes,
    competition: {
      id: competitionId("league-1"),
      name: options.competitionName ?? "Procedural League",
      format: { kind: "roundRobin", legs: 2 },
      participantIds: participants.map((participant) => participant.id),
      tieBreakers: ["points", "scoreDifference", "scoreFor", "headToHead", "participantName"],
    },
  };
}
