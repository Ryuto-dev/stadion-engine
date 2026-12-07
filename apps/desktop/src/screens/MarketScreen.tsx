// SPDX-License-Identifier: AGPL-3.0-or-later
import { useMemo, useState } from "react";
import { formatMarketEventDetail } from "@stadion-engine/football";
import { useLocale } from "../i18n/LocaleProvider";
import { formatMoney } from "../state/types";
import type { ClubView, MarketEventView, SeasonView } from "../worker/messages";

type KindFilter = "all" | MarketEventView["kind"];

interface MarketScreenProps {
  season: SeasonView;
  focusedClub: ClubView | null;
  focusedClubId: string | null;
  onFocusClub: (id: string) => void;
}

export function MarketScreen({
  season,
  focusedClub,
  focusedClubId,
  onFocusClub,
}: MarketScreenProps) {
  const { t, locale } = useLocale();
  const [kind, setKind] = useState<KindFilter>("all");
  const [scope, setScope] = useState<"league" | "club">("league");

  const events = useMemo(() => {
    let list = season.marketEvents;
    if (scope === "club" && focusedClubId) {
      list = list.filter((event) => event.fromId === focusedClubId || event.toId === focusedClubId);
    }
    if (kind !== "all") {
      list = list.filter((event) => event.kind === kind);
    }
    return [...list].reverse();
  }, [season.marketEvents, scope, focusedClubId, kind]);

  return (
    <div className="screen market-screen">
      <h2 className="screen-title">{t("desktop.market.title")}</h2>
      <p className="meta">{t("desktop.market.meta", { count: season.marketEvents.length })}</p>

      <div className="market-filters">
        <div className="field">
          <label htmlFor="market-scope">{t("desktop.market.scope")}</label>
          <select
            id="market-scope"
            value={scope}
            onChange={(event) => setScope(event.target.value as "league" | "club")}
          >
            <option value="league">{t("desktop.market.wholeLeague")}</option>
            <option value="club">{t("desktop.market.focusClub")}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="market-kind">{t("desktop.market.kind")}</label>
          <select
            id="market-kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as KindFilter)}
          >
            <option value="all">{t("desktop.market.all")}</option>
            <option value="transfer">{t("desktop.market.transfers")}</option>
            <option value="renewal">{t("desktop.market.renewals")}</option>
            <option value="listed">{t("desktop.market.listed")}</option>
          </select>
        </div>
        <div className="field club-picker">
          <label htmlFor="market-club">{t("desktop.market.focusClub")}</label>
          <select
            id="market-club"
            value={focusedClubId ?? ""}
            onChange={(event) => onFocusClub(event.target.value)}
          >
            {season.clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {focusedClub ? (
        <div className="finance-strip" aria-label="Focus club finances">
          <div>
            <span className="muted">{t("desktop.club.balance")}</span>
            <strong className="finance-value">{formatMoney(focusedClub.balance, locale)}</strong>
          </div>
          <div>
            <span className="muted">{t("desktop.club.transferBudget")}</span>
            <strong className="finance-value">
              {formatMoney(focusedClub.transferBudget, locale)}
            </strong>
          </div>
          <div>
            <span className="muted">{t("desktop.club.wageBudget")}</span>
            <strong className="finance-value">{formatMoney(focusedClub.wageBudget, locale)}</strong>
          </div>
        </div>
      ) : null}

      {events.length === 0 ? (
        <p className="empty">{t("desktop.market.empty")}</p>
      ) : (
        <ul className="market-list">
          {events.map((event, index) => (
            <li key={`${event.kind}-${event.athleteId}-${index}`} className="market-row">
              <span className="pos">{t(`desktop.inbox.kind.${event.kind}`)}</span>
              <span>{formatMarketEventDetail(event, t)}</span>
              {event.fee !== undefined ? (
                <span className="pts">{formatMoney(event.fee, locale)}</span>
              ) : event.wage !== undefined ? (
                <span className="muted">
                  {t("desktop.market.wage", { value: formatMoney(event.wage, locale) })}
                </span>
              ) : (
                <span className="muted">—</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
