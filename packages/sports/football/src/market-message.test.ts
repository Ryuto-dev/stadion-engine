// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import type { MarketEvent } from "./market-ai.js";
import { formatMarketEventDetail, marketEventMessage } from "./market-message.js";

describe("marketEventMessage", () => {
  it("builds transfer params from structured fields", () => {
    const event: MarketEvent = {
      kind: "transfer",
      athleteId: "a1",
      athleteName: "Pat",
      fromId: "s",
      toId: "b",
      fromName: "Sellers",
      toName: "Buyers",
      fee: 1000,
      detail: "Buyers signed Pat from Sellers for 1000",
    };
    expect(marketEventMessage(event)).toEqual({
      key: "market.transfer",
      params: { buyer: "Buyers", athlete: "Pat", seller: "Sellers", fee: 1000 },
    });
  });

  it("localizes via translator", () => {
    const event: MarketEvent = {
      kind: "renewal",
      athleteId: "a1",
      athleteName: "Pat",
      fromName: "Alpha",
      detail: "Alpha renewed Pat",
    };
    const line = formatMarketEventDetail(event, (key, params) => {
      if (key === "market.renewal") return `${params?.club} renovou ${params?.athlete}`;
      return key;
    });
    expect(line).toBe("Alpha renovou Pat");
  });
});
