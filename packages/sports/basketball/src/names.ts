// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Rng } from "@stadion-engine/kernel";

const FIRST_NAMES = [
  "Alex",
  "Blake",
  "Chris",
  "Dev",
  "Evan",
  "Finn",
  "Gray",
  "Hank",
  "Ivan",
  "Joel",
  "Kyle",
  "Leon",
  "Miles",
  "Nate",
  "Omar",
  "Pete",
  "Quinn",
  "Ray",
  "Sean",
  "Troy",
] as const;

const LAST_NAMES = [
  "Adler",
  "Brooks",
  "Carter",
  "Dixon",
  "Edwards",
  "Foster",
  "Grant",
  "Hayes",
  "Iverson",
  "Jones",
  "King",
  "Lopez",
  "Morris",
  "Nash",
  "Owens",
  "Price",
  "Reed",
  "Scott",
  "Turner",
  "Ward",
] as const;

const CITY_PREFIXES = [
  "Bay",
  "Capital",
  "Desert",
  "Harbor",
  "Lake",
  "Metro",
  "Prairie",
  "River",
  "Summit",
  "Valley",
] as const;

const TEAM_SUFFIXES = [
  "Aces",
  "Bolts",
  "Comets",
  "Dynamos",
  "Foxes",
  "Hawks",
  "Kings",
  "Lynx",
  "Raptors",
  "Wolves",
] as const;

function pick<T extends string>(rng: Rng, values: readonly T[]): T {
  const index = Math.floor(rng.next() * values.length);
  return values[index] ?? values[0]!;
}

export function generatePersonName(rng: Rng): string {
  return `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`;
}

export function generateClubName(rng: Rng, used: Set<string>): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const name = `${pick(rng, CITY_PREFIXES)} ${pick(rng, TEAM_SUFFIXES)}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const fallback = `Club ${used.size + 1}`;
  used.add(fallback);
  return fallback;
}
