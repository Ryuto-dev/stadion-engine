// SPDX-License-Identifier: AGPL-3.0-or-later
import { loadDataPackFromDirectory } from "@stadion-engine/data/node";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  footballCampaignFromSavePayload,
  footballSavePayloadFromCampaign,
  rehydrateFootballPayload,
} from "./save.js";
import {
  advanceFootballDay,
  advanceFootballDays,
  advanceFootballMatchday,
  createFootballCampaign,
  createFootballCampaignFromDataPack,
  playFootballCampaignToEnd,
  playFootballCampaignToEndByDay,
  runFootballSeason,
  runFootballSeasons,
} from "./season.js";

const samplePackDir = fileURLToPath(
  new URL("../../../data/fixtures/sample-fictional", import.meta.url),
);

describe("runFootballSeason", () => {
  it("produces a complete deterministic table for 8 teams", () => {
    const a = runFootballSeason({ seed: 42, teams: 8 });
    const b = runFootballSeason({ seed: 42, teams: 8 });

    expect(a.standings).toEqual(b.standings);
    expect(a.marketEvents).toEqual(b.marketEvents);
    expect(a.standings).toHaveLength(8);
    expect(a.standings.every((row) => row.played === 14)).toBe(true);
    expect(a.standings[0]?.points).toBeGreaterThan(0);
    expect(a.marketEvents.length).toBeGreaterThan(0);
  });
});

describe("observer campaign", () => {
  it("matchday advances match a full runFootballSeason with the same seed", () => {
    const full = runFootballSeason({ seed: 42, teams: 8 });
    const campaign = createFootballCampaign({ seed: 42, teams: 8 });
    expect(campaign.phase).toBe("playing");
    expect(campaign.nextRound).toBe(1);
    expect(campaign.fixtures.every((fixture) => fixture.result === undefined)).toBe(true);

    playFootballCampaignToEnd(campaign);

    expect(campaign.phase).toBe("ended");
    expect(campaign.standings).toEqual(full.standings);
    expect(campaign.marketEvents).toEqual(full.marketEvents);
    expect(campaign.fixtures.map((fixture) => fixture.result)).toEqual(
      full.fixtures.map((fixture) => fixture.result),
    );
  });

  it("pauses mid-season with only k rounds played", () => {
    const campaign = createFootballCampaign({ seed: 99, teams: 6 });
    const k = 3;
    for (let i = 0; i < k; i += 1) {
      advanceFootballMatchday(campaign);
    }

    expect(campaign.phase).toBe("playing");
    expect(campaign.nextRound).toBe(campaign.rounds[k]);
    const played = campaign.standings.map((row) => row.played);
    expect(played.every((value) => value === k)).toBe(true);
    const finishedFixtures = campaign.fixtures.filter((fixture) => fixture.result !== undefined);
    const expectedPerRound = campaign.teams / 2;
    expect(finishedFixtures).toHaveLength(k * expectedPerRound);
  });

  it("runs the winter window once on the winter round", () => {
    const campaign = createFootballCampaign({ seed: 7, teams: 6 });
    const summerEvents = campaign.marketEvents.length;
    expect(summerEvents).toBeGreaterThan(0);

    while (campaign.phase === "playing" && campaign.nextRound !== campaign.winterRound) {
      advanceFootballMatchday(campaign);
    }
    expect(campaign.winterDone).toBe(false);
    expect(campaign.nextRound).toBe(campaign.winterRound);

    advanceFootballMatchday(campaign);
    expect(campaign.winterDone).toBe(true);
    const afterWinter = campaign.marketEvents.length;
    expect(afterWinter).toBeGreaterThan(summerEvents);

    const beforeMore = campaign.marketEvents.length;
    advanceFootballMatchday(campaign);
    expect(campaign.marketEvents.length).toBe(beforeMore);
  });

  it("round-trips a mid-campaign save and continues from the same nextRound", () => {
    const campaign = createFootballCampaign({ seed: 55, teams: 6 });
    advanceFootballMatchday(campaign);
    advanceFootballMatchday(campaign);
    const nextRound = campaign.nextRound;
    const payload = rehydrateFootballPayload(footballSavePayloadFromCampaign(campaign));
    const resumed = footballCampaignFromSavePayload(payload, 55);
    expect(resumed).not.toBeNull();
    expect(resumed!.nextRound).toBe(nextRound);
    expect(resumed!.phase).toBe("playing");

    playFootballCampaignToEnd(resumed!);
    const full = runFootballSeason({ seed: 55, teams: 6 });
    expect(resumed!.standings).toEqual(full.standings);
  });

  it("starts a campaign from a football data pack", () => {
    const loaded = loadDataPackFromDirectory(samplePackDir);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;

    const campaign = createFootballCampaignFromDataPack(loaded.pack, { seed: 42 });
    expect(campaign.phase).toBe("playing");
    expect(campaign.teams).toBe(4);
    expect(campaign.universe.participants).toHaveLength(4);
    expect(campaign.fixtures.every((fixture) => fixture.result === undefined)).toBe(true);

    advanceFootballMatchday(campaign);
    expect(campaign.standings.every((row) => row.played === 1)).toBe(true);
  });
});

describe("calendar day campaign", () => {
  it("assigns scheduledOn and advances rest days without playing", () => {
    const campaign = createFootballCampaign({ seed: 42, teams: 6 });
    expect(campaign.currentDate).toBe(campaign.seasonStartDate);
    expect(campaign.fixtures.every((fixture) => Boolean(fixture.scheduledOn))).toBe(true);

    const firstDate = campaign.fixtures.find((fixture) => fixture.round === 1)?.scheduledOn;
    expect(firstDate).toBe(campaign.currentDate);

    // If we somehow start before kickoff... (same day is matchday for round 1)
    advanceFootballDay(campaign);
    expect(campaign.standings.every((row) => row.played === 1)).toBe(true);
    expect(campaign.currentDate > (firstDate ?? "")).toBe(true);

    const midDate = campaign.currentDate;
    const playedBefore = campaign.standings[0]?.played ?? 0;
    // Rest day until next Saturday (+6 more days from day after match → next match is +6 from current)
    let guard = 0;
    while (
      campaign.phase === "playing" &&
      campaign.fixtures.every(
        (fixture) => fixture.scheduledOn !== campaign.currentDate || Boolean(fixture.result),
      ) &&
      guard < 10
    ) {
      advanceFootballDay(campaign);
      guard += 1;
    }
    expect(campaign.currentDate > midDate).toBe(true);
    // Either we landed on next matchday (played increases) or still resting
    expect((campaign.standings[0]?.played ?? 0) >= playedBefore).toBe(true);
  });

  it("runs winter window on winterDate via day advance", () => {
    const campaign = createFootballCampaign({ seed: 7, teams: 6 });
    const summerEvents = campaign.marketEvents.length;
    expect(campaign.winterDone).toBe(false);

    while (campaign.phase === "playing" && campaign.currentDate !== campaign.winterDate) {
      advanceFootballDay(campaign);
    }
    expect(campaign.currentDate).toBe(campaign.winterDate);
    expect(campaign.winterDone).toBe(false);

    advanceFootballDay(campaign);
    expect(campaign.winterDone).toBe(true);
    expect(campaign.marketEvents.length).toBeGreaterThan(summerEvents);
  });

  it("round-trips currentDate through save/load", () => {
    const campaign = createFootballCampaign({ seed: 55, teams: 6 });
    advanceFootballDays(campaign, 3);
    const date = campaign.currentDate;
    const payload = footballSavePayloadFromCampaign(campaign);
    const resumed = footballCampaignFromSavePayload(payload, 55);
    expect(resumed).not.toBeNull();
    expect(resumed!.currentDate).toBe(date);
    expect(resumed!.seasonStartDate).toBe(campaign.seasonStartDate);
  });

  it("playFootballCampaignToEndByDay finishes the season", () => {
    const campaign = createFootballCampaign({ seed: 11, teams: 4 });
    playFootballCampaignToEndByDay(campaign);
    expect(campaign.phase).toBe("ended");
    expect(campaign.fixtures.every((fixture) => fixture.result !== undefined)).toBe(true);
  });
});

describe("runFootballSeasons", () => {
  it("runs 20 seasons quickly without unbounded ability inflation", () => {
    const report = runFootballSeasons({ seed: 7, teams: 10, seasons: 20 });

    expect(report.elapsedMs).toBeLessThan(15_000);
    expect(report.averageCurrentAbilitySeries).toHaveLength(20);

    const first = report.averageCurrentAbilitySeries[0] ?? 0;
    const last =
      report.averageCurrentAbilitySeries[report.averageCurrentAbilitySeries.length - 1] ?? 0;

    // Aging + soft caps should prevent runaway growth.
    expect(last).toBeLessThan(first + 25);
    expect(Math.max(...report.averageCurrentAbilitySeries)).toBeLessThan(180);

    // Champions should not be the exact same club every season.
    expect(new Set(report.championIds).size).toBeGreaterThan(1);
  });
});
