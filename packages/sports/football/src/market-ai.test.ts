// SPDX-License-Identifier: AGPL-3.0-or-later
import { createRng } from "@stadion-engine/kernel";
import { describe, expect, it } from "vitest";
import { generateFootballUniverse } from "./generate.js";
import { runFootballTransferWindow } from "./market-ai.js";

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

    // At least some contract state should remain defined after the window.
    expect(Object.values(universe.athletes).some((athlete) => athlete.contract)).toBe(true);
    expect(beforeOwnership.length).toBeGreaterThan(0);
  });
});
