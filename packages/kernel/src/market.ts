// SPDX-License-Identifier: AGPL-3.0-or-later
import type { AthleteId, ParticipantId } from "./ids.js";
import type { Athlete, Participant } from "./types.js";

/** Open/closed transfer window metadata (sport-agnostic). */
export interface TransferWindow {
  id: string;
  /** ISO-8601 calendar date. */
  opensOn: string;
  /** ISO-8601 calendar date. */
  closesOn: string;
}

export interface TransferDeal {
  athleteId: AthleteId;
  sellerId: ParticipantId;
  buyerId: ParticipantId;
  fee: number;
  wage: number;
  /** ISO-8601 calendar date. */
  expiresOn: string;
}

export interface ContractRenewal {
  athleteId: AthleteId;
  participantId: ParticipantId;
  wage: number;
  expiresOn: string;
}

export type MarketMutationResult = { ok: true } | { ok: false; reason: string };

function findParticipant(participants: Participant[], id: ParticipantId): Participant | undefined {
  return participants.find((participant) => participant.id === id);
}

/**
 * Moves an athlete between participants and settles the fee against balances
 * and transfer budgets. Pure financial/squad mutation — valuation is external.
 */
export function executeTransfer<TAttributes>(options: {
  participants: Participant[];
  athletes: Record<string, Athlete<TAttributes>>;
  deal: TransferDeal;
}): MarketMutationResult {
  const { participants, athletes, deal } = options;
  if (deal.sellerId === deal.buyerId) {
    return { ok: false, reason: "buyer and seller must differ" };
  }
  if (deal.fee < 0 || deal.wage < 0) {
    return { ok: false, reason: "fee and wage must be non-negative" };
  }

  const seller = findParticipant(participants, deal.sellerId);
  const buyer = findParticipant(participants, deal.buyerId);
  const athlete = athletes[deal.athleteId];
  if (!seller || !buyer || !athlete) {
    return { ok: false, reason: "missing participant or athlete" };
  }
  if (!seller.squad.includes(deal.athleteId)) {
    return { ok: false, reason: "seller does not own athlete" };
  }
  if (buyer.squad.includes(deal.athleteId)) {
    return { ok: false, reason: "buyer already owns athlete" };
  }
  if (buyer.finances.transferBudget < deal.fee || buyer.finances.balance < deal.fee) {
    return { ok: false, reason: "buyer cannot afford fee" };
  }

  seller.squad = seller.squad.filter((id) => id !== deal.athleteId);
  buyer.squad = [...buyer.squad, deal.athleteId];

  buyer.finances.balance -= deal.fee;
  buyer.finances.transferBudget -= deal.fee;
  seller.finances.balance += deal.fee;
  seller.finances.transferBudget += Math.floor(deal.fee * 0.35);

  athletes[deal.athleteId] = {
    ...athlete,
    contract: {
      participantId: deal.buyerId,
      wage: deal.wage,
      expiresOn: deal.expiresOn,
    },
  };

  return { ok: true };
}

/** Extends an athlete contract in place when the club still owns them. */
export function renewContract<TAttributes>(options: {
  participants: Participant[];
  athletes: Record<string, Athlete<TAttributes>>;
  renewal: ContractRenewal;
}): MarketMutationResult {
  const { participants, athletes, renewal } = options;
  const club = findParticipant(participants, renewal.participantId);
  const athlete = athletes[renewal.athleteId];
  if (!club || !athlete) {
    return { ok: false, reason: "missing participant or athlete" };
  }
  if (!club.squad.includes(renewal.athleteId)) {
    return { ok: false, reason: "club does not own athlete" };
  }
  if (renewal.wage < 0) {
    return { ok: false, reason: "wage must be non-negative" };
  }

  athletes[renewal.athleteId] = {
    ...athlete,
    contract: {
      participantId: renewal.participantId,
      wage: renewal.wage,
      expiresOn: renewal.expiresOn,
    },
  };
  return { ok: true };
}

/** Credits matchday revenue to the home club (gate + broadcast stub). */
export function applyMatchdayRevenue(
  home: Participant,
  away: Participant,
  options?: { base?: number },
): number {
  const base = options?.base ?? 25_000;
  const revenue = Math.round(base + home.reputation * 4 + away.reputation * 1.5);
  home.finances.balance += revenue;
  home.finances.transferBudget += Math.floor(revenue * 0.15);
  return revenue;
}

/** Pays weekly-ish wages for the whole squad (one matchday slice). */
export function paySquadWages<TAttributes>(
  club: Participant,
  athletes: Record<string, Athlete<TAttributes>>,
): number {
  let total = 0;
  for (const id of club.squad) {
    const athlete = athletes[id];
    total += athlete?.contract?.wage ?? 0;
  }
  // Matchday wage slice ≈ weekly / 2 for a compressed calendar.
  const slice = Math.round(total / 2);
  club.finances.balance -= slice;
  return slice;
}
