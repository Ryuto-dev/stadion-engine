// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import {
  buyFootballAthlete,
  isFootballTransferWindowOpen,
  MIN_SQUAD_FOR_SALE,
  sellFootballAthlete,
} from "./market-manual.js";
import { advanceFootballMatchday, createFootballCampaign } from "./season.js";

describe("manual football transfers", () => {
  it("opens the summer window before the first matchday", () => {
    const campaign = createFootballCampaign({ seed: 42, teams: 8 });
    expect(isFootballTransferWindowOpen(campaign)).toBe(true);
  });

  it("closes after the first matchday until winter", () => {
    const campaign = createFootballCampaign({ seed: 42, teams: 8 });
    advanceFootballMatchday(campaign);
    expect(isFootballTransferWindowOpen(campaign)).toBe(false);
  });

  it("buys an athlete for the focus club during the summer window", () => {
    const campaign = createFootballCampaign({ seed: 7, teams: 8 });
    const buyer = campaign.universe.participants[0]!;
    buyer.finances.transferBudget = Math.max(buyer.finances.transferBudget, 500_000);
    buyer.finances.balance = Math.max(buyer.finances.balance, 500_000);
    const target = campaign.universe.participants
      .slice(1)
      .flatMap((club) =>
        club.squad
          .map((id) => ({ id, club, athlete: campaign.universe.athletes[id] }))
          .filter((entry) => entry.athlete && club.squad.length > MIN_SQUAD_FOR_SALE),
      )
      .sort((a, b) => (a.athlete?.currentAbility ?? 0) - (b.athlete?.currentAbility ?? 0))[0];

    expect(target).toBeDefined();
    const beforeBudget = buyer.finances.transferBudget;
    const beforeSize = buyer.squad.length;

    const result = buyFootballAthlete(campaign, {
      buyerId: buyer.id,
      athleteId: target!.id,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(buyer.squad).toContain(target!.id);
    expect(buyer.squad.length).toBe(beforeSize + 1);
    expect(buyer.finances.transferBudget).toBeLessThan(beforeBudget);
    expect(campaign.marketEvents.at(-1)?.kind).toBe("transfer");
  });

  it("rejects a buy when the window is closed", () => {
    const campaign = createFootballCampaign({ seed: 11, teams: 8 });
    advanceFootballMatchday(campaign);
    const buyer = campaign.universe.participants[0]!;
    const other = campaign.universe.participants[1]!;
    const athleteId = other.squad[0]!;

    const result = buyFootballAthlete(campaign, { buyerId: buyer.id, athleteId });
    expect(result).toEqual({ ok: false, reason: "transfer window is closed" });
  });

  it("sells an athlete from the focus club to an AI buyer", () => {
    const campaign = createFootballCampaign({ seed: 19, teams: 8 });
    const seller = campaign.universe.participants.find(
      (club) => club.squad.length > MIN_SQUAD_FOR_SALE,
    )!;
    for (const club of campaign.universe.participants) {
      if (club.id === seller.id) continue;
      club.finances.transferBudget = Math.max(club.finances.transferBudget, 500_000);
      club.finances.balance = Math.max(club.finances.balance, 500_000);
    }
    const athleteId = seller.squad
      .map((id) => campaign.universe.athletes[id]!)
      .sort((a, b) => a.currentAbility - b.currentAbility)[0]!.id;
    const beforeSize = seller.squad.length;
    const beforeBalance = seller.finances.balance;

    const result = sellFootballAthlete(campaign, { sellerId: seller.id, athleteId });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(seller.squad).not.toContain(athleteId);
    expect(seller.squad.length).toBe(beforeSize - 1);
    expect(seller.finances.balance).toBeGreaterThan(beforeBalance);
  });

  it("rejects selling the same club's athlete to itself via buy", () => {
    const campaign = createFootballCampaign({ seed: 23, teams: 8 });
    const club = campaign.universe.participants[0]!;
    const athleteId = club.squad[0]!;
    const result = buyFootballAthlete(campaign, { buyerId: club.id, athleteId });
    expect(result.ok).toBe(false);
  });
});
