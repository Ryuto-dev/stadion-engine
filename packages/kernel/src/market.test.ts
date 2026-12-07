// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { athleteId, participantId } from "./ids.js";
import { applyMatchdayRevenue, executeTransfer, renewContract } from "./market.js";
import type { Athlete, Participant } from "./types.js";

function club(id: string, squad: string[], money: number): Participant {
  return {
    id: participantId(id),
    name: id,
    reputation: 5_000,
    squad: squad.map((value) => athleteId(value)),
    finances: {
      balance: money,
      transferBudget: money,
      wageBudget: money,
    },
  };
}

function player(id: string, clubId: string): Athlete {
  return {
    id: athleteId(id),
    name: id,
    birthDate: "2000-01-01",
    positions: ["mf"],
    attributes: { skill: 10 },
    currentAbility: 100,
    potentialAbility: 120,
    contract: {
      participantId: participantId(clubId),
      wage: 1_000,
      expiresOn: "2027-06-30",
    },
    form: 1,
    fatigue: 0,
    injuryDaysRemaining: 0,
  };
}

describe("market primitives", () => {
  it("executes a transfer and renews a contract", () => {
    const seller = club("seller", ["a1"], 100_000);
    const buyer = club("buyer", [], 500_000);
    const athletes: Record<string, Athlete> = {
      a1: player("a1", "seller"),
    };

    const transfer = executeTransfer({
      participants: [seller, buyer],
      athletes,
      deal: {
        athleteId: athleteId("a1"),
        sellerId: seller.id,
        buyerId: buyer.id,
        fee: 50_000,
        wage: 2_000,
        expiresOn: "2029-06-30",
      },
    });
    expect(transfer.ok).toBe(true);
    expect(buyer.squad).toEqual([athleteId("a1")]);
    expect(seller.squad).toEqual([]);
    expect(buyer.finances.balance).toBe(450_000);
    expect(athletes.a1?.contract?.participantId).toBe(buyer.id);

    const renewal = renewContract({
      participants: [seller, buyer],
      athletes,
      renewal: {
        athleteId: athleteId("a1"),
        participantId: buyer.id,
        wage: 2_500,
        expiresOn: "2030-06-30",
      },
    });
    expect(renewal.ok).toBe(true);
    expect(athletes.a1?.contract?.wage).toBe(2_500);
  });

  it("credits matchday revenue to the home club", () => {
    const home = club("home", [], 10_000);
    const away = club("away", [], 10_000);
    const revenue = applyMatchdayRevenue(home, away, { base: 10_000 });
    expect(revenue).toBeGreaterThan(10_000);
    expect(home.finances.balance).toBeGreaterThan(10_000);
  });
});
