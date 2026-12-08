// SPDX-License-Identifier: AGPL-3.0-or-later
import type { MarketEvent } from "./market-ai.js";

export type MarketTranslate = (key: string, params?: Record<string, unknown> | undefined) => string;

/** Adapt i18next (or similar) `t` into {@link MarketTranslate} under exactOptionalPropertyTypes. */
export function adaptMarketTranslate(
  t: (key: string, options?: object) => string,
): MarketTranslate {
  return (key, params) => (params === undefined ? t(key) : t(key, params));
}

function resolveClubName(
  event: MarketEvent,
  side: "from" | "to",
  nameById?: Readonly<Record<string, string>>,
): string {
  if (side === "from") {
    if (event.fromName) return event.fromName;
    if (event.fromId && nameById?.[event.fromId]) return nameById[event.fromId]!;
    return event.fromId ?? "";
  }
  if (event.toName) return event.toName;
  if (event.toId && nameById?.[event.toId]) return nameById[event.toId]!;
  return event.toId ?? "";
}

/** i18n key + params for a market event (`market.*` in @stadion-engine/i18n). */
export function marketEventMessage(
  event: MarketEvent,
  nameById?: Readonly<Record<string, string>>,
): { key: string; params: Record<string, unknown> } {
  const from = resolveClubName(event, "from", nameById);
  const to = resolveClubName(event, "to", nameById);

  if (event.kind === "renewal") {
    return {
      key: "market.renewal",
      params: { club: from || to, athlete: event.athleteName },
    };
  }
  if (event.kind === "listed") {
    return {
      key: "market.listed",
      params: {
        club: from,
        athlete: event.athleteName,
        fee: event.fee ?? 0,
      },
    };
  }
  return {
    key: "market.transfer",
    params: {
      buyer: to,
      athlete: event.athleteName,
      seller: from,
      fee: event.fee ?? 0,
    },
  };
}

/** Localized one-line market detail; falls back to English `detail` if translate misses. */
export function formatMarketEventDetail(
  event: MarketEvent,
  t: MarketTranslate,
  nameById?: Readonly<Record<string, string>>,
): string {
  const { key, params } = marketEventMessage(event, nameById);
  const localized = t(key, params);
  if (!localized || localized === key) return event.detail;
  return localized;
}

export function formatMarketEvents(
  events: readonly MarketEvent[],
  t?: MarketTranslate,
  nameById?: Readonly<Record<string, string>>,
): string {
  const lines = events
    .filter((event) => event.kind === "transfer" || event.kind === "renewal")
    .map((event) => (t ? `- ${formatMarketEventDetail(event, t, nameById)}` : `- ${event.detail}`));
  if (lines.length === 0) {
    return t ? t("market.empty") : "(no market activity)";
  }
  return lines.join("\n");
}
