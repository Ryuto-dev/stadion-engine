// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Rng } from "@stadion-engine/kernel";

const FIRST_NAMES = [
  "Alex",
  "Sam",
  "Jordan",
  "Casey",
  "Riley",
  "Morgan",
  "Jamie",
  "Taylor",
  "Quinn",
  "Avery",
  "Cameron",
  "Drew",
  "Elliot",
  "Finley",
  "Harper",
  "Kai",
  "Logan",
  "Noah",
  "Owen",
  "Parker",
  "Reese",
  "Shane",
  "Tyler",
  "Val",
] as const;

const LAST_NAMES = [
  "Stone",
  "Rivera",
  "Bennett",
  "Clarke",
  "Duarte",
  "Ellis",
  "Farrell",
  "Garcia",
  "Hayes",
  "Ito",
  "Jensen",
  "Khan",
  "Lopez",
  "Martins",
  "Nolan",
  "Okada",
  "Patel",
  "Quinn",
  "Romero",
  "Silva",
  "Turner",
  "Ueda",
  "Vargas",
  "Walsh",
] as const;

const CLUB_PREFIXES = [
  "North",
  "South",
  "East",
  "West",
  "Central",
  "Royal",
  "United",
  "Athletic",
  "Olympic",
  "City",
  "Port",
  "Valley",
  "Harbor",
  "Summit",
  "River",
  "Forest",
] as const;

const CLUB_SUFFIXES = [
  "FC",
  "SC",
  "United",
  "Athletic",
  "Rovers",
  "Wanderers",
  "Town",
  "City",
] as const;

function pick<T>(items: readonly T[], rng: Rng): T {
  const index = Math.floor(rng.next() * items.length);
  return items[Math.min(index, items.length - 1)] as T;
}

export function generatePersonName(rng: Rng): string {
  return `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`;
}

export function generateClubName(rng: Rng): string {
  return `${pick(CLUB_PREFIXES, rng)} ${pick(CLUB_SUFFIXES, rng)}`;
}
