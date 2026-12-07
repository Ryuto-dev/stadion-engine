// SPDX-License-Identifier: AGPL-3.0-or-later
import { useLocale } from "../i18n/LocaleProvider";
import { formatFixtureDate } from "../state/types";
import type { ClubView, FixtureView, SeasonView } from "../worker/messages";

interface HomeScreenProps {
  season: SeasonView;
  focusedClub: ClubView | null;
  nextFixtures: FixtureView[];
  latestFixtures: FixtureView[];
  inboxCount: number;
  canContinue: boolean;
  busy: boolean;
  onContinue: () => void;
  onOpenMatch: () => void;
  onOpenInbox: () => void;
}

export function HomeScreen({
  season,
  focusedClub,
  nextFixtures,
  latestFixtures,
  inboxCount,
  canContinue,
  busy,
  onContinue,
  onOpenMatch,
  onOpenInbox,
}: HomeScreenProps) {
  const { t, locale } = useLocale();
  const preview = nextFixtures.slice(0, 6);
  const standing = focusedClub
    ? season.standings.find((row) => row.participantId === focusedClub.id)
    : undefined;

  return (
    <div className="screen home-screen">
      <h2 className="screen-title">{t("desktop.home.title")}</h2>
      <p className="meta">
        {t("desktop.home.overview")}
        {focusedClub ? t("desktop.home.focusing", { club: focusedClub.name }) : ""}
      </p>

      <div className="home-grid">
        <section className="home-panel" aria-label="Next matchday">
          <div className="home-panel-head">
            <h3 className="home-panel-title">{t("desktop.home.nextMatchday")}</h3>
            {season.phase === "playing" ? (
              <button type="button" className="btn btn-compact btn-secondary" onClick={onOpenMatch}>
                {t("desktop.home.matchCentre")}
              </button>
            ) : null}
          </div>
          {season.phase !== "playing" ? (
            <p className="empty">{t("desktop.home.seasonFinished")}</p>
          ) : preview.length === 0 ? (
            <p className="empty">{t("desktop.home.noFixtures")}</p>
          ) : (
            <ul className="fixtures-list">
              {preview.map((fixture) => (
                <li className="fixture-row" key={fixture.id}>
                  <span className="muted fixture-date">
                    {formatFixtureDate(fixture.scheduledOn, locale)}
                  </span>
                  <span className="muted">R{fixture.round}</span>
                  <span className="fixture-home">{fixture.homeName}</span>
                  <span className="fixture-vs muted">vs</span>
                  <span className="fixture-away">{fixture.awayName}</span>
                </li>
              ))}
            </ul>
          )}
          {nextFixtures.length > preview.length ? (
            <p className="muted fixtures-hint">
              {t("desktop.home.moreFixtures", { count: nextFixtures.length - preview.length })}
            </p>
          ) : null}
        </section>

        <section className="home-panel" aria-label="Focus club form">
          <h3 className="home-panel-title">{t("desktop.home.focusClub")}</h3>
          {focusedClub && standing ? (
            <div className="home-club-stats">
              <p>
                <strong>{focusedClub.name}</strong>
              </p>
              <p className="muted">
                {t("desktop.table.p")} {standing.played} · {t("desktop.table.w")} {standing.won} ·{" "}
                {t("desktop.table.d")} {standing.drawn} · {t("desktop.table.l")} {standing.lost} ·{" "}
                <span className="pts">
                  {standing.points} {t("desktop.table.pts")}
                </span>
              </p>
              <p className="muted">
                {t("desktop.table.gf")} {standing.scoreFor} · {t("desktop.table.ga")}{" "}
                {standing.scoreAgainst} ·{" "}
                {t("desktop.home.strategy", { id: focusedClub.strategyId })}
              </p>
            </div>
          ) : (
            <p className="empty">{t("desktop.home.selectFocus")}</p>
          )}
        </section>

        <section className="home-panel" aria-label="Latest results">
          <h3 className="home-panel-title">{t("desktop.home.latestResults")}</h3>
          {latestFixtures.length === 0 ? (
            <p className="empty">{t("desktop.home.noMatchesYet")}</p>
          ) : (
            <ul className="results-list">
              {latestFixtures.map((fixture) => (
                <li className="result-row" key={fixture.id}>
                  <span className="muted fixture-date">
                    {formatFixtureDate(fixture.scheduledOn, locale)}
                  </span>
                  <span className="muted">R{fixture.round}</span>
                  <span>{fixture.homeName}</span>
                  <strong>
                    {fixture.homeScore ?? "-"}–{fixture.awayScore ?? "-"}
                  </strong>
                  <span>{fixture.awayName}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="home-panel" aria-label="Quick links">
          <h3 className="home-panel-title">{t("desktop.home.pulse")}</h3>
          <ul className="home-pulse">
            <li>{t("desktop.home.marketLog", { count: season.marketEvents.length })}</li>
            <li>
              <button type="button" className="linkish" onClick={onOpenInbox}>
                {t("desktop.home.inboxItems", { count: inboxCount })}
              </button>
            </li>
          </ul>
          <button
            className="btn"
            type="button"
            disabled={busy || !canContinue}
            onClick={onContinue}
          >
            {busy ? t("desktop.working") : t("desktop.continue")}
          </button>
        </section>
      </div>
    </div>
  );
}
