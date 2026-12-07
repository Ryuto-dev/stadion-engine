// SPDX-License-Identifier: AGPL-3.0-or-later
import type { SeasonView } from "../worker/messages";

export type InboxKind = "round" | "transfer" | "renewal" | "listed" | "season" | "window";

export interface InboxItem {
  id: string;
  kind: InboxKind;
  title: string;
  body: string;
  /** Higher = more recent within a derived snapshot. */
  sortKey: number;
}

/** Build a read-only inbox from the current season snapshot (no engine changes). */
export function deriveInbox(season: SeasonView): InboxItem[] {
  const items: InboxItem[] = [];

  items.push({
    id: "season-start",
    kind: "season",
    title: season.packName
      ? `${season.packName} campaign underway`
      : `Season ${season.seasonYear} underway`,
    body: `${season.teams} clubs · seed ${season.seed} · observer mode`,
    sortKey: 0,
  });

  const summerish = season.marketEvents.slice(0, Math.min(8, season.marketEvents.length));
  if (summerish.length > 0 && season.lastPlayedRound === 0) {
    items.push({
      id: "window-summer",
      kind: "window",
      title: "Summer transfer window activity",
      body: `${summerish.length} early market moves recorded before kickoff.`,
      sortKey: 1,
    });
  }

  for (let i = 0; i < season.marketEvents.length; i += 1) {
    const event = season.marketEvents[i]!;
    items.push({
      id: `market-${i}-${event.athleteId}`,
      kind: event.kind,
      title:
        event.kind === "transfer"
          ? `Transfer: ${event.athleteName}`
          : event.kind === "renewal"
            ? `Renewal: ${event.athleteName}`
            : `Listed: ${event.athleteName}`,
      body: event.detail,
      sortKey: 1000 + i,
    });
  }

  if (season.lastPlayedRound > 0) {
    const round = season.lastPlayedRound;
    const fixtures = season.fixtures.filter((fixture) => fixture.round === round);
    const scores = fixtures
      .map((fixture) => {
        const hs = fixture.homeScore ?? "-";
        const as = fixture.awayScore ?? "-";
        return `${fixture.homeName} ${hs}–${as} ${fixture.awayName}`;
      })
      .join(" · ");
    items.push({
      id: `round-${round}`,
      kind: "round",
      title: `Matchday ${round} complete`,
      body: scores || `${fixtures.length} fixtures played.`,
      sortKey: 10_000 + round,
    });
  }

  if (season.phase === "ended") {
    const champion = season.standings[0];
    items.push({
      id: "season-end",
      kind: "season",
      title: "Season finished",
      body: champion
        ? `Champions: ${champion.name} (${champion.points} pts). Aging and budgets applied.`
        : "End-of-season processing complete.",
      sortKey: 50_000,
    });
  }

  return items.sort((a, b) => b.sortKey - a.sortKey);
}
