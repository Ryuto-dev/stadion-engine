// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  executeTransfer,
  renewContract,
  type Athlete,
  type ParticipantId,
  type Rng,
  type TransferDeal,
} from "@stadion-engine/kernel";
import type { FootballAttributes } from "./attributes.js";
import type { FootballUniverse } from "./generate.js";
import { athleteAge } from "./progression.js";

export type MarketEventKind = "transfer" | "renewal" | "listed";

export interface MarketEvent {
  kind: MarketEventKind;
  athleteId: string;
  athleteName: string;
  fromId?: string;
  toId?: string;
  /** Club name for fromId at event time (presentation / i18n). */
  fromName?: string;
  /** Club name for toId at event time (presentation / i18n). */
  toName?: string;
  fee?: number;
  wage?: number;
  /** English fallback line for saves / tooling without a translator. */
  detail: string;
}

/**
 * Transfer fee estimate aligned with generated club finances
 * (`transferBudget ≈ reputation * 20`, typically ~40k–180k).
 *
 * Mid CA (~150) prices around ~60k so richer clubs can buy and poorer
 * clubs still compete for weaker/aged players. Manual and AI markets
 * both use this value (no separate scale factor).
 */
export const MARKET_VALUE_PER_CA = 400;
export const MARKET_VALUE_PER_UPSIDE = 150;

export function estimateFootballMarketValue(
  athlete: Athlete<FootballAttributes>,
  seasonYear: number,
): number {
  const age = athleteAge(athlete, seasonYear);
  const ageFactor = age <= 24 ? 1.25 : age <= 29 ? 1 : age <= 32 ? 0.7 : 0.4;
  const upside = Math.max(0, athlete.potentialAbility - athlete.currentAbility);
  const raw = athlete.currentAbility * MARKET_VALUE_PER_CA + upside * MARKET_VALUE_PER_UPSIDE;
  return Math.max(5_000, Math.round(raw * ageFactor));
}

function squadWageBill(universe: FootballUniverse, clubId: string): number {
  const club = universe.participants.find((participant) => participant.id === clubId);
  if (!club) return 0;
  return club.squad.reduce((sum, id) => {
    return sum + (universe.athletes[id]?.contract?.wage ?? 0);
  }, 0);
}

function positionCounts(universe: FootballUniverse, clubId: string): Record<string, number> {
  const counts: Record<string, number> = {};
  const club = universe.participants.find((participant) => participant.id === clubId);
  if (!club) return counts;
  for (const id of club.squad) {
    const athlete = universe.athletes[id];
    const position = athlete?.positions[0] ?? "mf";
    counts[position] = (counts[position] ?? 0) + 1;
  }
  return counts;
}

function weakestPosition(counts: Record<string, number>): string {
  const order = ["gk", "df", "mf", "fw"] as const;
  let weakest: (typeof order)[number] = "mf";
  let score = Number.POSITIVE_INFINITY;
  for (const position of order) {
    const minimum = position === "gk" ? 2 : 4;
    const value = (counts[position] ?? 0) - minimum;
    if (value < score) {
      score = value;
      weakest = position;
    }
  }
  return weakest;
}

function isExpiringSoon(expiresOn: string | undefined, seasonYear: number): boolean {
  if (!expiresOn) return true;
  const year = Number(expiresOn.slice(0, 4));
  return year <= seasonYear + 1;
}

/**
 * Simple club AI for a transfer window: renew key players, sell surplus/weak
 * options, then buy to cover the weakest position within budget.
 */
export function runFootballTransferWindow(
  universe: FootballUniverse,
  rng: Rng,
  options?: { maxTransfers?: number },
): MarketEvent[] {
  const maxTransfers = options?.maxTransfers ?? 12;
  const events: MarketEvent[] = [];
  const seasonYear = universe.seasonYear;
  let transfersDone = 0;

  for (const club of universe.participants) {
    for (const athleteId of [...club.squad]) {
      const athlete = universe.athletes[athleteId];
      if (!athlete?.contract) continue;
      if (!isExpiringSoon(athlete.contract.expiresOn, seasonYear)) continue;
      if (athlete.currentAbility < 85) continue;

      const wage = Math.round(athlete.contract.wage * (1.05 + rng.next() * 0.1));
      const years = 2 + Math.floor(rng.next() * 3);
      const result = renewContract({
        participants: universe.participants,
        athletes: universe.athletes,
        renewal: {
          athleteId: athlete.id,
          participantId: club.id,
          wage,
          expiresOn: `${seasonYear + years}-06-30`,
        },
      });
      if (!result.ok) continue;
      events.push({
        kind: "renewal",
        athleteId: athlete.id,
        athleteName: athlete.name,
        fromId: club.id,
        toId: club.id,
        fromName: club.name,
        toName: club.name,
        wage,
        detail: `${club.name} renewed ${athlete.name}`,
      });
    }
  }

  type Listing = {
    sellerId: ParticipantId;
    athleteId: string;
    ask: number;
  };
  const listings: Listing[] = [];

  for (const club of universe.participants) {
    const counts = positionCounts(universe, club.id);
    const wageBill = squadWageBill(universe, club.id);
    const underWagePressure = wageBill > club.finances.wageBudget;

    const ranked = club.squad
      .map((id) => universe.athletes[id])
      .filter((athlete): athlete is Athlete<FootballAttributes> => Boolean(athlete))
      .sort((a, b) => a.currentAbility - b.currentAbility);

    for (const athlete of ranked) {
      const position = athlete.positions[0] ?? "mf";
      const surplus = (counts[position] ?? 0) > (position === "gk" ? 2 : 5);
      const aging = athleteAge(athlete, seasonYear) >= 32;
      const weak = athlete.currentAbility < 75;
      if (!(surplus || aging || (underWagePressure && weak))) continue;

      const ask = estimateFootballMarketValue(athlete, seasonYear);
      listings.push({
        sellerId: club.id,
        athleteId: athlete.id,
        ask,
      });
      events.push({
        kind: "listed",
        athleteId: athlete.id,
        athleteName: athlete.name,
        fromId: club.id,
        fromName: club.name,
        fee: ask,
        detail: `${club.name} listed ${athlete.name}`,
      });
      counts[position] = (counts[position] ?? 1) - 1;
      if (listings.filter((item) => item.sellerId === club.id).length >= 2) break;
    }
  }

  const buyers = [...universe.participants].sort(
    (a, b) => b.finances.transferBudget - a.finances.transferBudget,
  );

  for (const buyer of buyers) {
    if (transfersDone >= maxTransfers) break;
    const counts = positionCounts(universe, buyer.id);
    const need = weakestPosition(counts);

    const candidates = listings
      .filter((listing) => listing.sellerId !== buyer.id)
      .map((listing) => ({
        listing,
        athlete: universe.athletes[listing.athleteId],
      }))
      .filter(
        (
          entry,
        ): entry is {
          listing: Listing;
          athlete: Athlete<FootballAttributes>;
        } =>
          Boolean(entry.athlete) &&
          (entry.athlete?.positions[0] ?? "mf") === need &&
          buyer.finances.transferBudget >= entry.listing.ask &&
          buyer.finances.balance >= entry.listing.ask,
      )
      .sort(
        (a, b) =>
          b.athlete.currentAbility - a.athlete.currentAbility || a.listing.ask - b.listing.ask,
      );

    const pick = candidates[0];
    if (!pick) continue;

    const fee = Math.round(pick.listing.ask * (0.9 + rng.next() * 0.15));
    if (fee > buyer.finances.transferBudget || fee > buyer.finances.balance) {
      continue;
    }

    const wage = Math.round(
      (pick.athlete.contract?.wage ?? pick.athlete.currentAbility * 40) *
        (1.05 + rng.next() * 0.15),
    );
    const deal: TransferDeal = {
      athleteId: pick.athlete.id,
      sellerId: pick.listing.sellerId,
      buyerId: buyer.id,
      fee,
      wage,
      expiresOn: `${seasonYear + 3}-06-30`,
    };

    const result = executeTransfer({
      participants: universe.participants,
      athletes: universe.athletes,
      deal,
    });
    if (!result.ok) continue;

    transfersDone += 1;
    const sellerName =
      universe.participants.find((participant) => participant.id === deal.sellerId)?.name ??
      deal.sellerId;
    events.push({
      kind: "transfer",
      athleteId: pick.athlete.id,
      athleteName: pick.athlete.name,
      fromId: deal.sellerId,
      toId: deal.buyerId,
      fromName: sellerName,
      toName: buyer.name,
      fee,
      wage,
      detail: `${buyer.name} signed ${pick.athlete.name} from ${sellerName} for ${fee}`,
    });

    const idx = listings.findIndex((item) => item.athleteId === pick.athlete.id);
    if (idx >= 0) listings.splice(idx, 1);
  }

  return events;
}
