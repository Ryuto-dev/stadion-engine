// SPDX-License-Identifier: AGPL-3.0-or-later
import { useMemo, useState } from "react";
import { formatMarketEventDetail } from "@stadion-engine/football";
import { useLocale } from "../i18n/LocaleProvider";
import { formatMoney } from "../state/types";
import type { ClubView, MarketEventView, SeasonView, SquadPlayerView } from "../worker/messages";

type KindFilter = "all" | MarketEventView["kind"];

interface MarketScreenProps {
  season: SeasonView;
  focusedClub: ClubView | null;
  focusedClubId: string | null;
  onFocusClub: (id: string) => void;
  managedClubId?: string | null;
  busy: boolean;
  onBuyAthlete: (athleteId: string) => void;
  onSellAthlete: (athleteId: string) => void;
}

export function MarketScreen({
  season,
  focusedClub,
  focusedClubId,
  onFocusClub,
  managedClubId,
  busy,
  onBuyAthlete,
  onSellAthlete,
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

  const buyTargets = useMemo(() => {
    if (!focusedClubId) return [];
    const rows: Array<SquadPlayerView & { clubName: string; clubId: string }> = [];
    for (const club of season.clubs) {
      if (club.id === focusedClubId) continue;
      for (const player of club.squad) {
        rows.push({ ...player, clubName: club.name, clubId: club.id });
      }
    }
    return rows
      .sort((a, b) => a.marketValue - b.marketValue || b.currentAbility - a.currentAbility)
      .slice(0, 24);
  }, [season.clubs, focusedClubId]);

  const sellTargets = focusedClub?.squad ?? [];
  const canAct = season.transferWindowOpen && Boolean(focusedClubId) && !busy;

  return (
    <div className="screen market-screen">
      <h2 className="screen-title">{t("desktop.market.title")}</h2>
      <p className="meta">{t("desktop.market.meta", { count: season.marketEvents.length })}</p>
      <p className={`meta ${season.transferWindowOpen ? "status-ok" : "muted"}`}>
        {season.transferWindowOpen
          ? t("desktop.market.windowOpen")
          : t("desktop.market.windowClosed")}
      </p>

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
        {managedClubId ? null : (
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
        )}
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

      {focusedClub ? (
        <div className="market-layout">
          <section className="market-actions-block">
            <h3 className="section-title">{t("desktop.market.buyTitle")}</h3>
            <p className="meta">{t("desktop.market.buyMeta")}</p>
            {buyTargets.length === 0 ? (
              <p className="empty">{t("desktop.market.noTargets")}</p>
            ) : (
              <ul className="market-list">
                {buyTargets.map((player) => {
                  const canAfford =
                    focusedClub.transferBudget >= player.marketValue &&
                    focusedClub.balance >= player.marketValue;
                  return (
                    <li key={`buy-${player.athleteId}`} className="market-row market-row-action">
                      <span className="pos">{player.position}</span>
                      <span>
                        {player.name}
                        <span className="muted">
                          {" "}
                          · {player.clubName} · CA {player.currentAbility}
                        </span>
                      </span>
                      <span className="pts">{formatMoney(player.marketValue, locale)}</span>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={!canAct || !canAfford}
                        onClick={() => onBuyAthlete(player.athleteId)}
                      >
                        {t("desktop.market.buy")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="market-actions-block">
            <h3 className="section-title">{t("desktop.market.sellTitle")}</h3>
            <p className="meta">{t("desktop.market.sellMeta")}</p>
            {sellTargets.length === 0 ? (
              <p className="empty">{t("desktop.market.noTargets")}</p>
            ) : (
              <ul className="market-list">
                {sellTargets.map((player) => (
                  <li key={`sell-${player.athleteId}`} className="market-row market-row-action">
                    <span className="pos">{player.position}</span>
                    <span>
                      {player.name}
                      <span className="muted"> · CA {player.currentAbility}</span>
                    </span>
                    <span className="pts">{formatMoney(player.marketValue, locale)}</span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={!canAct}
                      onClick={() => onSellAthlete(player.athleteId)}
                    >
                      {t("desktop.market.sell")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      <h3 className="section-title">{t("desktop.market.logTitle")}</h3>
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
