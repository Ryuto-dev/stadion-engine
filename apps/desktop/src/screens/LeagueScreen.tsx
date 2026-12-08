// SPDX-License-Identifier: AGPL-3.0-or-later
import { ClubNameCell } from "../components/ClubNameCell";
import { useLocale } from "../i18n/LocaleProvider";
import { PitchView } from "../PitchView";
import type { LeagueSubId } from "../state/types";
import { formatFixtureDate, seasonMetaParams } from "../state/types";
import type { ClubView, FixtureView, SeasonView } from "../worker/messages";

interface LeagueScreenProps {
  season: SeasonView;
  sub: LeagueSubId;
  onSub: (id: LeagueSubId) => void;
  nextFixtures: FixtureView[];
  latestFixtures: FixtureView[];
  selectedFixture: FixtureView | null;
  onSelectFixture: (id: string) => void;
  pitchClubs: { home: ClubView; away: ClubView } | null;
  strategyByClubId: Record<string, string>;
  seed: number;
  campaignEnded: boolean;
}

const SUB_KEYS: { id: LeagueSubId; key: string }[] = [
  { id: "table", key: "desktop.league.table" },
  { id: "fixtures", key: "desktop.league.fixtures" },
  { id: "results", key: "desktop.league.results" },
];

export function LeagueScreen({
  season,
  sub,
  onSub,
  nextFixtures,
  latestFixtures,
  selectedFixture,
  onSelectFixture,
  pitchClubs,
  strategyByClubId,
  seed,
  campaignEnded,
}: LeagueScreenProps) {
  const { t, locale } = useLocale();
  const nextMatchDate =
    nextFixtures.find((fixture) => fixture.scheduledOn)?.scheduledOn ?? season.currentDate;

  return (
    <div className="screen league-screen">
      <h2 className="screen-title">{t("desktop.league.title")}</h2>
      <div className="sub-nav" role="tablist" aria-label="League views">
        {SUB_KEYS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="tab"
            role="tab"
            aria-selected={sub === item.id}
            onClick={() => onSub(item.id)}
          >
            {t(item.key)}
          </button>
        ))}
      </div>

      <div className="view-body" key={sub}>
        {sub === "table" ? (
          <>
            <p className="meta">{t("desktop.seasonMeta", seasonMetaParams(season))}</p>
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t("desktop.table.club")}</th>
                  <th>{t("desktop.table.p")}</th>
                  <th>{t("desktop.table.w")}</th>
                  <th>{t("desktop.table.d")}</th>
                  <th>{t("desktop.table.l")}</th>
                  <th>{t("desktop.table.gf")}</th>
                  <th>{t("desktop.table.ga")}</th>
                  <th>{t("desktop.table.gd")}</th>
                  <th>{t("desktop.table.pts")}</th>
                </tr>
              </thead>
              <tbody>
                {season.standings.map((row, index) => {
                  const gd = row.scoreFor - row.scoreAgainst;
                  const club = season.clubs.find((item) => item.id === row.participantId);
                  return (
                    <tr key={row.participantId}>
                      <td>{index + 1}</td>
                      <td>
                        <ClubNameCell name={row.name} crest={club?.graphics.crest} />
                      </td>
                      <td>{row.played}</td>
                      <td>{row.won}</td>
                      <td>{row.drawn}</td>
                      <td>{row.lost}</td>
                      <td>{row.scoreFor}</td>
                      <td>{row.scoreAgainst}</td>
                      <td>{gd}</td>
                      <td className="pts">{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        ) : null}

        {sub === "fixtures" ? (
          <div className="fixtures-layout">
            {campaignEnded ? (
              <p className="empty">{t("desktop.league.seasonFinishedFixtures")}</p>
            ) : (
              <>
                <p className="meta">
                  {t("desktop.todayFixtures", { date: season.currentDate })}
                  {" · "}
                  {t("desktop.upcomingFixtures", {
                    date: formatFixtureDate(nextMatchDate, locale),
                  })}
                  {" · "}
                  {t("desktop.league.nextMatchday", {
                    round: season.nextRound,
                    total: season.totalRounds,
                  })}
                </p>
                <ul className="fixtures-list" aria-label="Next matchday fixtures">
                  {nextFixtures.map((fixture) => {
                    const home = season.clubs.find((club) => club.id === fixture.homeId);
                    const away = season.clubs.find((club) => club.id === fixture.awayId);
                    return (
                      <li className="fixture-row" key={fixture.id}>
                        <span className="muted fixture-date">
                          {formatFixtureDate(fixture.scheduledOn, locale)}
                        </span>
                        <span className="muted">R{fixture.round}</span>
                        <span className="fixture-home">
                          <ClubNameCell name={fixture.homeName} crest={home?.graphics.crest} />
                        </span>
                        <span className="fixture-vs muted">vs</span>
                        <span className="fixture-away">
                          <ClubNameCell name={fixture.awayName} crest={away?.graphics.crest} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        ) : null}

        {sub === "results" ? (
          <div className="results-layout">
            <div className="results-side">
              <p className="meta">
                {season.lastPlayedRound <= 0
                  ? t("desktop.league.noResultsYet")
                  : t("desktop.league.roundPick", {
                      round: season.lastPlayedRound,
                      final: campaignEnded ? t("desktop.league.final") : "",
                    })}
              </p>
              <div className="results-list">
                {latestFixtures.map((fixture) => (
                  <button
                    type="button"
                    className={`result-row result-button${selectedFixture?.id === fixture.id ? " selected" : ""}`}
                    key={fixture.id}
                    onClick={() => onSelectFixture(fixture.id)}
                  >
                    <span className="muted fixture-date">
                      {formatFixtureDate(fixture.scheduledOn, locale)}
                    </span>
                    <span className="muted">R{fixture.round}</span>
                    <span>{fixture.homeName}</span>
                    <strong>
                      {fixture.homeScore ?? "-"}–{fixture.awayScore ?? "-"}
                    </strong>
                    <span>{fixture.awayName}</span>
                  </button>
                ))}
              </div>
            </div>
            {selectedFixture && pitchClubs ? (
              <PitchView
                homeName={selectedFixture.homeName}
                awayName={selectedFixture.awayName}
                homeStrategy={strategyByClubId[pitchClubs.home.id] ?? pitchClubs.home.strategyId}
                awayStrategy={strategyByClubId[pitchClubs.away.id] ?? pitchClubs.away.strategyId}
                homeLineup={pitchClubs.home.lineup}
                awayLineup={pitchClubs.away.lineup}
                seed={seed + selectedFixture.round * 97}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
