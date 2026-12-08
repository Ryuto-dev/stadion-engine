// SPDX-License-Identifier: AGPL-3.0-or-later
import { createRng } from "@stadion-engine/kernel";
import { describe, expect, it } from "vitest";
import { generateFootballUniverse } from "./generate.js";
import {
  estimateFootballMarketValue,
  MARKET_VALUE_PER_CA,
  runFootballTransferWindow,
} from "./market-ai.js";

describe("estimateFootballMarketValue", () => {
  it("prices typical athletes inside generated transfer budgets", () => {
    const universe = generateFootballUniverse(createRng(42), {
      teamCount: 12,
      seasonYear: 2026,
    });
    const budgets = universe.participants.map((club) => club.finances.transferBudget);
    const maxBudget = Math.max(...budgets);
    const medianBudget = [...budgets].sort((a, b) => a - b)[Math.floor(budgets.length / 2)]!;

    const fees = Object.values(universe.athletes).map((athlete) =>
      estimateFootballMarketValue(athlete, universe.seasonYear),
    );
    const minFee = Math.min(...fees);
    const maxFee = Math.max(...fees);
    const medianFee = [...fees].sort((a, b) => a - b)[Math.floor(fees.length / 2)]!;

    expect(minFee).toBeGreaterThanOrEqual(5_000);
    // Stars may exceed poorer budgets, but not the richest club.
    expect(maxFee).toBeLessThanOrEqual(maxBudget * 1.35);
    // Median player should be buyable by a median club.
    expect(medianFee).toBeLessThanOrEqual(medianBudget);
    // Sanity: formula still scales with CA.
    expect(MARKET_VALUE_PER_CA).toBe(400);
  });
});

describe("runFootballTransferWindow", () => {
  it("produces renewals and/or transfers without breaking squad ownership", () => {
    const rng = createRng(99);
    const universe = generateFootballUniverse(rng, { teamCount: 8, seasonYear: 2026 });
    const beforeOwnership = Object.values(universe.athletes).map((athlete) => ({
      id: athlete.id,
      club: athlete.contract?.participantId,
    }));

    const events = runFootballTransferWindow(universe, createRng(123), {
      maxTransfers: 8,
    });

    expect(events.length).toBeGreaterThan(0);

    for (const athlete of Object.values(universe.athletes)) {
      const owners = universe.participants.filter((club) => club.squad.includes(athlete.id));
      expect(owners.length).toBeLessThanOrEqual(1);
      if (athlete.contract) {
        const owner = owners[0];
        if (owner) {
          expect(athlete.contract.participantId).toBe(owner.id);
        }
      }
    }

    expect(Object.values(universe.athletes).some((athlete) => athlete.contract)).toBe(true);
    expect(beforeOwnership.length).toBeGreaterThan(0);
  });

  it("completes at least one transfer with a fixed seed", () => {
    const universe = generateFootballUniverse(createRng(42), {
      teamCount: 12,
      seasonYear: 2026,
    });
    const events = runFootballTransferWindow(universe, createRng(7), { maxTransfers: 10 });
    expect(events.some((event) => event.kind === "transfer")).toBe(true);
    expect(events.some((event) => event.kind === "listed")).toBe(true);
  });
});
