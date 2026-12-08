// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { estimateFootballMarketValue } from "./market-ai.js";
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
    const year = campaign.universe.seasonYear;
    const buyer = [...campaign.universe.participants].sort(
      (a, b) => b.finances.transferBudget - a.finances.transferBudget,
    )[0]!;
    const target = campaign.universe.participants
      .filter((club) => club.id !== buyer.id)
      .flatMap((club) =>
        club.squad.length > MIN_SQUAD_FOR_SALE
          ? club.squad.map((id) => ({
              id,
              club,
              athlete: campaign.universe.athletes[id]!,
            }))
          : [],
      )
      .filter((entry) => {
        const fee = estimateFootballMarketValue(entry.athlete, year);
        return buyer.finances.transferBudget >= fee && buyer.finances.balance >= fee;
      })
      .sort((a, b) => a.athlete.currentAbility - b.athlete.currentAbility)[0];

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
    const year = campaign.universe.seasonYear;
    const seller = campaign.universe.participants.find(
      (club) => club.squad.length > MIN_SQUAD_FOR_SALE,
    )!;
    const athlete = seller.squad
      .map((id) => campaign.universe.athletes[id]!)
      .sort((a, b) => a.currentAbility - b.currentAbility)[0]!;
    const fee = estimateFootballMarketValue(athlete, year);
    const canBuy = campaign.universe.participants.some(
      (club) =>
        club.id !== seller.id &&
        club.finances.transferBudget >= fee &&
        club.finances.balance >= fee,
    );
    expect(canBuy).toBe(true);

    const beforeSize = seller.squad.length;
    const beforeBalance = seller.finances.balance;

    const result = sellFootballAthlete(campaign, {
      sellerId: seller.id,
      athleteId: athlete.id,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(seller.squad).not.toContain(athlete.id);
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
