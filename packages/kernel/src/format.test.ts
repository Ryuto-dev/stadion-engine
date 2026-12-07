// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { formatStandingsTable } from "./format.js";
import { participantId } from "./ids.js";
import type { StandingRow } from "./table.js";

describe("formatStandingsTable", () => {
  it("renders agnostic score headers by default", () => {
    const row: StandingRow = {
      participantId: participantId("c1"),
      played: 2,
      won: 1,
      drawn: 0,
      lost: 1,
      scoreFor: 210,
      scoreAgainst: 205,
      points: 1,
    };
    const table = formatStandingsTable([row], { [row.participantId]: "Metro Hawks" });
    expect(table).toContain("SF");
    expect(table).toContain("SA");
    expect(table).toContain("Metro Hawks");
  });
});
